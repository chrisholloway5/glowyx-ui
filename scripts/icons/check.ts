/**
 * Checks drawings against docs/icons.md and says what to do about each complaint. Run:
 * `node scripts/icons/check.ts [ids or categories]`, without any for the whole set. "mend" has to be
 * put right and makes the script fail; "look" asks for a second look.
 *
 * It looks only at drawings that have changed since they were last checked, but it always compares
 * every drawing with all others. It lists the "look" remarks of those it has looked at; `--all` looks
 * at every drawing again and lists everything.
 */
import { createHash } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  type Drawing,
  drawing,
  drawingIds,
  iconsFolder,
  isBadge,
  readDrawing,
  type Shape,
} from "./drawing.ts";
import { distanceToPoints, flatten, isInside, lengthOf, type Point, sample } from "./geometry.ts";
import { hashesOf, hashOfScript, Kept, notesFile } from "./kept.ts";
import { lucideTraces, lucideVersion, nearest, trace } from "./lucide.ts";
import {
  alike,
  coverage,
  difference,
  type Picture,
  type Print,
  patches,
  pictureOf,
  printFrom,
  printOf,
  slivers,
} from "./pictures.ts";
import { forEach } from "./pool.ts";
import { art, isLinesOnly, pens, visibleShapes } from "./styles.ts";

export interface Complaint {
  /** What `allow` in the drawing's file calls it. */
  name: string;
  level: "mend" | "look";
  text: string;
}
type Report = (name: string, level: Complaint["level"], text: string) => void;

/** The numbers of docs/icons.md. */
export const limits = {
  /** Ink stays this far from the edge of the grid. */
  margin: 1.5,
  /** The larger side of a drawing's ink. */
  reach: 18,
  shapes: 12,
  /** The box around a dot that a badge may take away: a wheel or a light, but not what a thing is known by. */
  hidden: 10,
  /** Between two shapes that don't touch. */
  gap: 1.25,
  outline: [0.08, 0.31],
  solid: [0.15, 0.62],
  lucide: 0.85,
  double: 0.03,
} as const;

/** A name for a shape in a complaint, such as `shape 2 (cut, part "file")`. */
const nameOf = ({ group, role, parts }: Shape) =>
  `shape ${group + 1} (${role}${parts.length > 0 ? `, part "${parts.at(-1)}"` : ""})`;
const place = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
const percent = (share: number) => `${Math.round(share * 100)} %`;

/** The box around a drawing's ink in the outline style. */
export function inkBox(shapes: readonly Shape[]) {
  let [left, top, right, bottom] = [99, 99, -99, -99];
  for (const shape of shapes) {
    const pen = shape.role === "dot" ? 0 : pens.outline / 2;
    for (const [x, y] of shape.subpaths.flatMap((subpath) => sample(subpath, 0.1))) {
      left = Math.min(left, x - pen);
      top = Math.min(top, y - pen);
      right = Math.max(right, x + pen);
      bottom = Math.max(bottom, y + pen);
    }
  }
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/** In the line styles a dot goes whole where a badge touches it, and with it perhaps what the thing is known by. */
function checkHidden(one: Drawing, shapes: readonly Shape[], report: Report): void {
  if (!one.shapes.some(isBadge)) return;
  const seen = new Set(shapes);
  const hidden = one.shapes.filter((shape) => {
    if (shape.role !== "dot" || shape.only === "solid" || seen.has(shape)) return false;
    const { width, height } = inkBox([shape]);
    return width * height > limits.hidden;
  });
  if (hidden.length > 0) {
    report(
      "hidden",
      "mend",
      "the badge takes a dot away in the line styles: move the dot out of its reach, or leave it out",
    );
  }
}

function checkPlace(one: Drawing, shapes: readonly Shape[], report: Report): void {
  const { left, top, right, bottom, width, height } = inkBox(shapes);
  const { margin, reach } = limits;
  const over = (
    [
      ["left", margin - left],
      ["top", margin - top],
      ["right", right - (24 - margin)],
      ["bottom", bottom - (24 - margin)],
    ] as const
  ).filter(([, by]) => by > 0.13);
  for (const [side, by] of over) {
    report(
      "area",
      "mend",
      `reaches ${by.toFixed(2)} too far ${side}: ink stays inside 1.5 to 22.5`,
    );
  }
  if (Math.max(width, height) < reach - 0.3) {
    report(
      "size",
      "mend",
      `only ${width.toFixed(1)} × ${height.toFixed(1)}: make it fill a keyline (circle 21, square 18, upright 15 × 21, lying 21 × 15)`,
    );
  }
  // With a badge, the thing stays where it is without one, or makes room and the two are in the middle.
  const thing = inkBox(
    one.shapes.filter(
      (shape) => shape.only !== "solid" && !isBadge(shape) && !shape.parts.includes("slash"),
    ),
  );
  const nearest = (alone: number, both: number) =>
    Math.abs(alone / 2 - 12) < Math.abs(both / 2 - 12) ? alone / 2 - 12 : both / 2 - 12;
  const x = nearest(thing.left + thing.right, left + right);
  const y = nearest(thing.top + thing.bottom, top + bottom);
  const off = Math.max(Math.abs(x), Math.abs(y));
  if (off > 0.8) {
    report(
      "centre",
      off > 1.2 ? "mend" : "look",
      `sits ${x.toFixed(2)} right and ${y.toFixed(2)} below the middle: move it back`,
    );
  }
}

/** Upright and level lines are sharp at 16 px when their middle is at 2.25, 3.75, 5.25 and so on. */
function checkPixels(shapes: readonly Shape[], report: Report): void {
  const off = new Set<string>();
  let total = 0;
  let blurredLength = 0;
  for (const shape of shapes) {
    if (shape.role === "dot" || shape.turned) continue;
    for (const segment of shape.subpaths.flatMap((subpath) => subpath.segments)) {
      const length = lengthOf(segment);
      if (segment.kind !== "line" || length < 2.5) continue;
      const { from, to } = segment;
      const axis = Math.abs(from[0] - to[0]) < 0.01 ? 0 : Math.abs(from[1] - to[1]) < 0.01 ? 1 : 2;
      if (axis === 2) continue;
      total += length;
      const at = from[axis] as number;
      const step = (((at - 0.75) % 1.5) + 1.5) % 1.5;
      // The middle of the grid lies between two pixels, and what is centred has to go there.
      if (Math.min(step, 1.5 - step) < 0.01 || Math.abs(at - 12) < 0.01) continue;
      blurredLength += length;
      off.add(`${axis === 0 ? "x" : "y"} ${Math.round(at * 100) / 100}`);
    }
  }
  if (off.size === 0) return;
  report(
    "pixels",
    blurredLength > total / 2 ? "mend" : "look",
    `straight lines at ${[...off].join(", ")} blur at 16 px: put them at 2.25, 3.75, 5.25 … 21.75`,
  );
}

/** Two shapes touch, or there is a clear gap between them. */
function checkGaps(shapes: readonly Shape[], report: Report): void {
  const lines = shapes.map((shape) => ({
    shape,
    pen: shape.role === "dot" ? 0 : pens.outline / 2,
    points: shape.subpaths.flatMap((subpath) => sample(subpath, 0.25)),
    outlines: shape.subpaths.map((subpath) => flatten(subpath)),
  }));
  lines.forEach((one, index) => {
    for (const other of lines.slice(index + 1)) {
      // Dots inside a dot are holes in it, and the parts of a small badge belong together.
      if (one.shape.role === "dot" && other.shape.role === "dot") continue;
      let least = Number.POSITIVE_INFINITY;
      let where: Point = [0, 0];
      for (const point of one.points) {
        for (const outline of other.outlines) {
          const away = distanceToPoints(point, outline);
          if (away < least) [least, where] = [away, point];
        }
      }
      const gap = least - one.pen - other.pen;
      if (least < 0.3 || gap >= limits.gap - 0.02) continue;
      const between = `${nameOf(one.shape)} and ${nameOf(other.shape)}`;
      const how = gap <= 0.05 ? "half touch" : `are ${gap.toFixed(2)} apart`;
      report(
        "gap",
        gap < 0.9 ? "mend" : "look",
        `${between} ${how} near ${place(where)}: end one on the middle of the other's line, or leave 1.5`,
      );
    }
  });
}

/** In the solid style only what lies on the mass can be cut out, and only what lies off it shows. */
function checkRoles(shapes: readonly Shape[], report: Report): void {
  const solid = shapes.filter((shape) => shape.only !== "lines");
  // What stands in front with a gap around it shows wherever it is.
  const inFront = new Set(
    solid.filter((shape) => shape.clear !== undefined).map((shape) => shape.group),
  );
  solid.forEach((shape, index) => {
    if (shape.role !== "cut" && shape.role !== "line" && shape.role !== "hole") return;
    if (shape.role === "line" && inFront.has(shape.group)) return;
    const bodies = solid
      .filter((other, at) => other.role === "body" && (shape.role === "line" || at < index))
      .map((body) => body.subpaths.map((subpath) => flatten(subpath)));
    const points = shape.subpaths.flatMap((subpath) => sample(subpath, 0.25));
    const on =
      points.filter((point) => bodies.some((body) => isInside(point, body))).length / points.length;
    if (shape.role === "line" && on > 0.6) {
      report("line", "mend", `${nameOf(shape)} vanishes in the solid mass: make it a cut`);
    } else if (shape.role === "cut" && bodies.length === 0) {
      report("cut", "mend", `${nameOf(shape)} has no body behind it: make it a line`);
    } else if (shape.role !== "line" && on < 0.6) {
      report(
        "cut",
        "mend",
        `${percent(1 - on)} of ${nameOf(shape)} lies off the body and is lost in the solid style: make that a line`,
      );
    }
  });
}

/** The openings that ink encloses, larger than half a square unit. */
const openings = (drawn: Picture) =>
  patches(drawn, (at) => (drawn.ink[at] as number) < 0.5).filter(
    ({ area, atEdge }) => !atEdge && area > 0.5,
  );

async function checkPictures(one: Drawing, report: Report): Promise<void> {
  const size = 120;
  const [outline, bold, solid] = await Promise.all(
    (["outline", "bold", "solid"] as const).map((style) => pictureOf(art(one, style), size)),
  );
  if (!outline || !bold || !solid) return;

  const inOutline = openings(outline);
  const inBold = openings(bold);
  if (inBold.length < inOutline.length) {
    // Each opening in bold is the nearest one of the outline style, and of no other.
    const left = new Set(inOutline);
    for (const b of inBold) {
      const away = (a: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
      const [nearest] = [...left].sort((a, other) => away(a) - away(other));
      if (nearest && away(nearest) < Math.sqrt(nearest.area)) left.delete(nearest);
    }
    const lost = [...left];
    // The wider gap around a badge may also open one to the outside, which does no harm.
    const closed = lost.filter(({ pixels }) => {
      const blank = pixels.filter((at) => (bold.ink[at] as number) < 0.5).length;
      return blank < pixels.length / 4;
    });
    if (closed.length > 0 || lost.length === 0) {
      const near = closed.map(({ x, y }) => `${x},${y}`).join(" and ") || "a narrow place";
      report("opening", "mend", `an opening near ${near} closes in bold: make it 2.25 or wider`);
    }
  }

  const thin = slivers(solid, 0.7);
  for (const { area, x, y } of patches(thin, (at) => thin.ink[at] === 1)) {
    if (area < 0.6) continue;
    report(
      "sliver",
      "mend",
      `the solid style has a sliver near ${x},${y}: move the cut or the gap there`,
    );
  }

  const weigh = (style: "outline" | "solid", drawn: Picture) => {
    const share = coverage(drawn);
    const [least, most] = limits[style];
    const range = `${percent(least)} to ${percent(most)}`;
    if (share < least) {
      report(
        "weight",
        "mend",
        `${style} is light (${percent(share)}, not ${range}): draw it larger`,
      );
    } else if (share > most) {
      report(
        "weight",
        "mend",
        `${style} is heavy (${percent(share)}, not ${range}): leave details out, or make it smaller`,
      );
    }
  };
  weigh("outline", outline);
  weigh("solid", solid);
}

/** Lines, circles, frames and even shapes alone are nobody's drawing. */
export const isElementary = (one: Drawing) =>
  one.shapes.length <= 6 &&
  one.shapes.every(({ subpaths }) =>
    subpaths.every(({ segments }) => segments.every(({ kind }) => kind !== "cubic")),
  );

async function checkOriginal(one: Drawing, shapes: readonly Shape[], report: Report) {
  const lines = trace(shapes.flatMap((shape) => shape.subpaths));
  const [first] = nearest(lines, await lucideTraces());
  if (!first || first.share < limits.lucide) return;
  const like = `${percent(first.share)} of it lies on lucide's "${first.name}"`;
  if (isElementary(one)) {
    report("lucide", "look", `${like}: fine for plain geometry, otherwise find your own solution`);
  } else {
    report("lucide", "mend", `${like}: draw it again from the thing itself`);
  }
}

/** Everything there is to say about a drawing by itself, with what its file allows. */
export async function examine(one: Drawing): Promise<Complaint[]> {
  if (one.problems.length > 0) {
    return one.problems.map((text) => ({ name: "file", level: "mend", text }));
  }
  const complaints: Complaint[] = [];
  const report: Report = (name, level, text) => complaints.push({ name, level, text });
  const shapes = visibleShapes(one.shapes, pens.outline);
  // A badge has been looked at by itself: the thing it stands on is counted.
  const count = one.shapes.filter((shape) => !isBadge(shape)).length;
  if (count > limits.shapes) {
    report(
      "shapes",
      "mend",
      `${count} shapes, at most ${limits.shapes}: leave out what isn't needed to know it`,
    );
  }
  checkPlace(one, shapes, report);
  checkHidden(one, shapes, report);
  checkPixels(shapes, report);
  checkGaps(shapes, report);
  if (!isLinesOnly(one.shapes)) checkRoles(one.shapes, report);
  await checkPictures(one, report);
  await checkOriginal(one, shapes, report);
  return complaints;
}

/** What others have to do with a drawing. Left out where nobody has looked. */
export interface Neighbours {
  /** The drawings it can hardly be told apart from. */
  twins?: readonly string[] | undefined;
  /** The drawings with the same title. */
  namesakes?: readonly string[] | undefined;
}

/** Adds what the others give reason for, and takes out what the drawing's file allows. */
export function judge(
  { allow = {} }: Pick<Drawing, "allow">,
  examined: readonly Complaint[],
  { twins, namesakes = [] }: Neighbours = {},
): Complaint[] {
  if (examined.some(({ name }) => name === "file")) return [...examined];
  const complaints = [...examined];
  if (twins && twins.length > 0) {
    complaints.push({
      name: "double",
      level: "mend",
      text: `looks like ${twins.join(", ")}: make the difference larger, or drop one`,
    });
  }
  if (namesakes.length > 0) {
    complaints.push({
      name: "title",
      level: "mend",
      text: `has the same title as ${namesakes.join(", ")}: say what sets it apart`,
    });
  }
  for (const name of Object.keys(allow)) {
    if (name === "double" && !twins) continue;
    if (!complaints.some((complaint) => complaint.name === name)) {
      complaints.push({
        name: "allow",
        level: "mend",
        text: `"${name}" isn't needed: take it out`,
      });
    }
  }
  return complaints.filter(({ name }) => !(name in allow));
}

/** What the check knows of a drawing, and keeps until it changes. */
export interface Checked {
  title: string;
  category: string;
  allow: Record<string, string>;
  complaints: Complaint[];
  /** Its picture, unless the file is wrong. */
  ink?: Uint16Array;
  /** Its badge, and a mark of all that isn't the badge: members of a family have the same one. */
  badge?: string;
  thing?: string;
  /** What it says in letters. */
  word?: string;
}

/** A drawing's badge and what it stands on. */
function badgeOf({ shapes }: Drawing): Pick<Checked, "badge" | "thing"> {
  const badge = shapes.find(isBadge)?.parts.find((part) => part.startsWith("badge-"));
  if (!badge) return {};
  const thing = shapes.filter((shape) => !isBadge(shape)).map(({ parts: _, ...own }) => own);
  return { badge, thing: createHash("sha1").update(JSON.stringify(thing)).digest("hex") };
}

/** Works out everything about one drawing. pool.ts calls it by its name. */
export async function check(id: string, folder = iconsFolder): Promise<Checked> {
  const one = readDrawing(id, folder);
  const words = one.shapes.flatMap(({ word }) => word ?? []);
  return {
    title: one.title,
    category: one.category,
    allow: one.allow ?? {},
    complaints: await examine(one),
    ...(one.problems.length === 0 && { ink: (await printOf(art(one, "outline"))).ink }),
    ...badgeOf(one),
    ...(words.length > 0 && { word: words.join(" ") }),
  };
}

/**
 * Drawings that can hardly be told apart, by id. Members of a family differ in a small badge on a
 * thing that is the same, so there the badges are compared by themselves. Two different words are
 * always told apart: it is the job of letters.ts that no two signs look the same.
 */
export async function doubles(
  all: ReadonlyMap<string, Checked>,
  folder = iconsFolder,
): Promise<Map<string, string[]>> {
  const prints = [...all].flatMap(([id, { ink }]) => (ink ? [[id, printFrom(ink)] as const] : []));
  const found = alike(new Map(prints), limits.double);
  const badges = new Map<string, Promise<Print>>();
  const printOfBadge = (part: string) => {
    const shapes = () => drawing({ shapes: [{ part }] }, part, folder).shapes;
    const print = badges.get(part) ?? printOf(art({ shapes: shapes() }, "outline"));
    badges.set(part, print);
    return print;
  };
  for (const [id, others] of found) {
    const { badge, thing, word } = all.get(id) as Checked;
    if (!badge && !word) continue;
    const twins: string[] = [];
    for (const other of others) {
      const its = all.get(other) as Checked;
      if (word && its.word && its.word !== word) continue;
      const isMember = badge && its.badge && its.badge !== badge && its.thing === thing;
      const isTwin =
        !isMember ||
        difference(await printOfBadge(badge), await printOfBadge(its.badge as string)) <
          limits.double;
      if (isTwin) twins.push(other);
    }
    if (twins.length > 0) found.set(id, twins);
    else found.delete(id);
  }
  return found;
}

/** Drawings with the same title, by id. */
export function sameTitles(all: ReadonlyMap<string, Checked>): Map<string, string[]> {
  const byTitle = new Map<string, string[]>();
  for (const [id, { title }] of all) {
    const name = title.toLowerCase();
    byTitle.set(name, [...(byTitle.get(name) ?? []), id]);
  }
  return new Map(
    [...byTitle.values()]
      .filter((ids) => ids.length > 1)
      .flatMap((ids) => ids.map((id) => [id, ids.filter((other) => other !== id)] as const)),
  );
}

export interface CheckOptions {
  folder?: string;
  /** Looks at every drawing again. */
  again?: boolean;
  /** Where results are kept. Default: node_modules/.cache. */
  kept?: string;
  threads?: number;
  onProgress?: (done: number, of: number) => void;
}

/** Checks the whole set. `fresh` are the drawings it has looked at, the others hadn't changed. */
export async function checkSet({
  folder = iconsFolder,
  again = false,
  kept: keptIn,
  threads,
  onProgress,
}: CheckOptions = {}): Promise<{
  all: Map<string, Checked>;
  complaints: Map<string, Complaint[]>;
  fresh: Set<string>;
}> {
  const ids = drawingIds(folder);
  const script = hashOfScript(join(import.meta.dirname, "check.ts"), [
    `lucide-react ${lucideVersion()}`,
  ]);
  const kept = new Kept<Checked>("icons-check", script, keptIn);
  const hashes = hashesOf(ids, folder, folder === iconsFolder ? notesFile : undefined);
  const known = (id: string) => kept.get(id, hashes.get(id) as string);
  const fresh = ids.filter((id) => again || !known(id));
  const found = await forEach(new URL(import.meta.url), check, fresh, folder, {
    ...(threads && { threads }),
    onDone: (done) => onProgress?.(done, fresh.length),
  });
  fresh.forEach((id, at) => {
    kept.set(id, hashes.get(id) as string, found[at] as Checked);
  });
  kept.save();
  const all = new Map(ids.map((id) => [id, known(id) as Checked]));
  const twins = await doubles(all, folder);
  const namesakes = sameTitles(all);
  const complaints = new Map(
    Array.from(all, ([id, one]) => {
      const others = { twins: twins.get(id) ?? [], namesakes: namesakes.get(id) };
      return [id, judge(one, one.complaints, others)] as const;
    }),
  );
  return { all, complaints, fresh: new Set(fresh) };
}

const count = (number: number) => `${number} drawing${number === 1 ? "" : "s"}`;

async function run(args: string[]): Promise<void> {
  const names = args.filter((arg) => !arg.startsWith("--"));
  const again = args.includes("--all");
  const unknown = args.find((arg) => arg.startsWith("--") && arg !== "--all");
  if (unknown) throw new Error(`${unknown} isn't an option: there is --all`);
  let shown = 0;
  const { all, complaints, fresh } = await checkSet({
    again,
    onProgress: (done, of) => {
      if (done - shown < 1000) return;
      shown = done;
      console.error(`${done} of ${of}`);
    },
  });
  const picked = names.flatMap((name) => {
    if (all.has(name)) return [name];
    const members = [...all].filter(([, { category }]) => category === name).map(([id]) => id);
    if (members.length === 0) throw new Error(`"${name}" is neither a drawing nor a category`);
    return members;
  });
  const shownIds = names.length > 0 ? [...new Set(picked)] : [...all.keys()];
  let bad = 0;
  let quiet = 0;
  for (const id of shownIds) {
    const own = complaints.get(id) ?? [];
    for (const { name, level, text } of own) {
      if (level === "mend" || names.length > 0 || fresh.has(id)) {
        console.log(`${id}: ${level} [${name}] ${text}`);
      } else quiet++;
    }
    if (own.some(({ level }) => level === "mend")) bad++;
  }
  console.log(
    bad > 0 ? `${count(shownIds.length)}, ${bad} to mend` : `${count(shownIds.length)} ok`,
  );
  if (names.length === 0 && fresh.size < all.size) {
    const looks = quiet > 0 ? `, with ${quiet} for a second look: --all lists them` : "";
    console.log(`${fresh.size} looked at, the others hadn't changed${looks}`);
  }
  if (bad > 0) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    await run(process.argv.slice(2));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
