/**
 * Checks drawings against docs/icons.md and says what to do about each complaint. Run:
 * `node scripts/icons/check.ts [ids]`, without ids for the whole set. "mend" has to be put right and
 * makes the script fail; "look" asks for a second look. Given ids, it reads those drawings alone and
 * compares them with one another; add `--set` to look for doubles in the whole set too.
 */
import { pathToFileURL } from "node:url";
import { type Drawing, drawingIds, readDrawing, type Shape } from "./drawing.ts";
import { distanceToPoints, flatten, isInside, lengthOf, type Point, sample } from "./geometry.ts";
import { lucideTraces, nearest, trace } from "./lucide.ts";
import {
  blurred,
  coverage,
  difference,
  type Picture,
  patches,
  pictureOf,
  slivers,
} from "./pictures.ts";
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
  // With a badge, the thing itself stays where it is without one.
  const thing = inkBox(
    one.shapes.filter(
      ({ only, parts }) =>
        only !== "solid" && !parts.some((part) => part.startsWith("badge-") || part === "slash"),
    ),
  );
  const x = (thing.left + thing.right) / 2 - 12;
  const y = (thing.top + thing.bottom) / 2 - 12;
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
    const lost = inOutline.filter(
      (a) => !inBold.some((b) => Math.hypot(a.x - b.x, a.y - b.y) < Math.sqrt(a.area)),
    );
    const near = lost.map(({ x, y }) => `${x},${y}`).join(" and ") || "a narrow place";
    report("opening", "mend", `an opening near ${near} closes in bold: make it 2.25 or wider`);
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

/**
 * Everything there is to say about one drawing. `twins` are the drawings it can hardly be told apart
 * from; without them, nothing is said about doubles.
 */
export async function inspect(one: Drawing, twins?: readonly string[]): Promise<Complaint[]> {
  if (one.problems.length > 0) {
    return one.problems.map((text) => ({ name: "file", level: "mend", text }));
  }
  const complaints: Complaint[] = [];
  const report: Report = (name, level, text) => complaints.push({ name, level, text });
  const shapes = visibleShapes(one.shapes, pens.outline);
  if (one.shapes.length > limits.shapes) {
    report(
      "shapes",
      "mend",
      `${one.shapes.length} shapes, at most ${limits.shapes}: leave out what isn't needed to know it`,
    );
  }
  checkPlace(one, shapes, report);
  checkPixels(shapes, report);
  checkGaps(shapes, report);
  if (!isLinesOnly(one.shapes)) checkRoles(one.shapes, report);
  await checkPictures(one, report);
  await checkOriginal(one, shapes, report);
  if (twins && twins.length > 0) {
    report(
      "double",
      "mend",
      `looks like ${twins.join(", ")}: make the difference larger, or drop one`,
    );
  }

  const allowed = one.allow ?? {};
  for (const name of Object.keys(allowed)) {
    if (name === "double" && !twins) continue;
    if (!complaints.some((complaint) => complaint.name === name)) {
      complaints.push({
        name: "allow",
        level: "mend",
        text: `"${name}" isn't needed: take it out`,
      });
    }
  }
  return complaints.filter(({ name }) => !(name in allowed));
}

/** Drawings that can hardly be told apart, by id. */
export async function doubles(
  drawings: readonly Drawing[],
  others: readonly Drawing[] = drawings,
): Promise<Map<string, string[]>> {
  const pictures = new Map<string, Picture>();
  for (const one of new Set([...drawings, ...others])) {
    if (one.problems.length > 0) continue;
    pictures.set(one.id, blurred(await pictureOf(art(one, "outline"), 24)));
  }
  const found = new Map<string, string[]>();
  for (const { id } of drawings) {
    const own = pictures.get(id);
    if (!own) continue;
    const same = others.filter((other) => {
      const theirs = other.id === id ? undefined : pictures.get(other.id);
      return theirs && difference(own, theirs) < limits.double;
    });
    if (same.length > 0)
      found.set(
        id,
        same.map((other) => other.id),
      );
  }
  return found;
}

async function run(args: string[]): Promise<void> {
  const ids = args.filter((arg) => !arg.startsWith("--"));
  const drawings = (ids.length > 0 ? ids : drawingIds()).map((id) => readDrawing(id));
  const others = args.includes("--set") ? drawingIds().map((id) => readDrawing(id)) : drawings;
  const same = await doubles(drawings, others);
  // Only beside the whole set is it known that a drawing has no double.
  const isWhole = others.length === drawingIds().length;
  let bad = 0;
  for (const one of drawings) {
    const complaints = await inspect(one, same.get(one.id) ?? (isWhole ? [] : undefined));
    for (const { name, level, text } of complaints) {
      console.log(`${one.id}: ${level} [${name}] ${text}`);
    }
    if (complaints.some(({ level }) => level === "mend")) bad++;
  }
  const count = `${drawings.length} drawing${drawings.length === 1 ? "" : "s"}`;
  console.log(bad > 0 ? `${count}, ${bad} to mend` : `${count} ok`);
  if (bad > 0) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await run(process.argv.slice(2));
}
