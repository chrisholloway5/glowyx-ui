/**
 * What an icon's JSON file may hold, and how it becomes shapes with a role. docs/icons.md explains
 * the format to the people who draw.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  arc,
  type Corner,
  circle,
  cogCorners,
  crampedSides,
  ellipse,
  flipped,
  type Matrix,
  moved,
  parsePath,
  pathCommands,
  polygonCorners,
  polyline,
  rect,
  type Subpath,
  scaled,
  starCorners,
  transform,
  turned,
} from "./geometry.ts";
import { letterHeights, letterSigns, letters } from "./letters.ts";

export const roles = ["body", "hole", "cut", "line", "dot"] as const;
export type Role = (typeof roles)[number];

export const categories = [
  "accessibility",
  "ai",
  "animals",
  "appliances",
  "arrows",
  "audio",
  "aviation",
  "bathroom",
  "beauty",
  "billing",
  "buildings",
  "business",
  "calls",
  "charts",
  "cleaning",
  "cloud",
  "commerce",
  "communication",
  "connectivity",
  "construction",
  "crafts",
  "data",
  "design",
  "development",
  "devices",
  "diagrams",
  "drinks",
  "education",
  "electronics",
  "emergency",
  "emotions",
  "energy",
  "events",
  "fantasy",
  "fashion",
  "favorites",
  "files",
  "food",
  "furniture",
  "games",
  "garden",
  "gestures",
  "hardware",
  "health",
  "home",
  "interface",
  "kitchen",
  "landmarks",
  "law",
  "layout",
  "letters",
  "logistics",
  "mail",
  "manufacturing",
  "maps",
  "marine",
  "marketing",
  "math",
  "media",
  "medicine",
  "music",
  "nature",
  "notifications",
  "offers",
  "outdoors",
  "payments",
  "people",
  "photography",
  "places",
  "plants",
  "produce",
  "professions",
  "rail",
  "roads",
  "science",
  "security",
  "shapes",
  "signs",
  "social",
  "space",
  "sports",
  "status",
  "text",
  "time",
  "tools",
  "toys",
  "transport",
  "travel",
  "video",
  "weather",
  "work",
] as const;

/** One shape as a file writes it: one kind of geometry, and what happens to it. */
interface Geometry {
  circle?: [cx: number, cy: number, r: number];
  ellipse?: [cx: number, cy: number, rx: number, ry: number];
  rect?: [x: number, y: number, width: number, height: number, r: number];
  line?: [x1: number, y1: number, x2: number, y2: number];
  /** Points joined by straight lines, each corner rounded by its third number or by `r`. */
  points?: Corner[];
  /** Around a middle, with a corner on top. Corners rounded by `r`. */
  polygon?: [cx: number, cy: number, radius: number, sides: number];
  star?: [cx: number, cy: number, outer: number, inner: number, points: number];
  cog?: [cx: number, cy: number, outer: number, inner: number, teeth: number];
  r?: number;
  close?: boolean;
  /** From one angle to another, clockwise in degrees; 0 is on the right, 270 on top. */
  arc?: [cx: number, cy: number, r: number, from: number, to: number];
  path?: string;
  /** A word in capitals and digits, 6 units high or 7.5: the middle of the word, and its topmost line. */
  letters?: [word: string, cx: number, y: number, height?: number];
}
interface Placing {
  move?: [dx: number, dy: number];
  flip?: "x" | "y";
  /** Degrees clockwise, around the middle of the grid or around a point. */
  turn?: number | [degrees: number, cx: number, cy: number];
}
/** The middle of a badge, which stays where it is when the badge is made larger. */
const BADGE = 18.75;
export interface ShapeSource extends Geometry, Placing {
  role?: Role;
  part?: string;
  /** Copies around a point, the first where it is drawn. */
  repeat?: [count: number, cx: number, cy: number];
  /** Keeps what was drawn before at a distance: that many units, or outside a shape. */
  clear?: number | Geometry;
  only?: "lines" | "solid";
  /** In duotone, a line in the pale tone. */
  soft?: boolean;
  /** For letters: a line that stays fine where the style has a thicker pen, so that they stay open. */
  fine?: boolean;
  /** For a part that lies on a body, such as a badge in the middle of a circle: its lines are cut out, and it needs no gap. */
  inside?: boolean;
  /** For a badge: so many times as large around its own middle. The pens stay as they are. */
  scale?: number;
}
export interface PartSource {
  title: string;
  shapes: ShapeSource[];
}
export interface DrawingSource {
  id: string;
  title: string;
  category: string;
  tags: string[];
  mirror?: boolean;
  shapes: ShapeSource[];
  /** Complaints of check.ts that don't hold for this drawing, each with the reason. */
  allow?: Record<string, string>;
}

/** A shape ready to be drawn in any style. */
export interface Shape {
  role: Role;
  subpaths: Subpath[];
  clear?: number | Subpath[];
  only?: "lines" | "solid";
  soft?: boolean;
  fine?: boolean;
  /** The word it writes, if it is one. */
  word?: string;
  /** Which of the file's shapes it is: the shapes of one part keep no gap among themselves. */
  group: number;
  /** The parts it comes from, the outermost first. */
  parts: string[];
  /** Whether it was placed by a turn that leaves the grid. */
  turned: boolean;
}

/** Whether a shape is a badge's: a small sign that says more about the thing it stands at. */
export const isBadge = ({ parts }: Pick<Shape, "parts">) =>
  parts.some((part) => part.startsWith("badge-"));

export interface Drawing extends Omit<DrawingSource, "shapes"> {
  shapes: Shape[];
  /** Everything wrong with the file, each with what to do about it. */
  problems: string[];
  /** How many shapes the file itself lists. */
  listed: number;
}

export const iconsFolder = join(import.meta.dirname, "..", "..", "packages", "ui", "icons");

/** Every drawing's id, in alphabetical order. */
export const drawingIds = (folder = iconsFolder) =>
  readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -5))
    .sort();

const kinds = [
  "circle",
  "ellipse",
  "rect",
  "line",
  "points",
  "polygon",
  "star",
  "cog",
  "arc",
  "path",
  "letters",
  "part",
] as const;
const sizes = {
  circle: 3,
  ellipse: 4,
  rect: 5,
  line: 4,
  polygon: 4,
  star: 5,
  cog: 5,
  arc: 5,
} as const;
const known = new Set<string>([
  ...kinds,
  "role",
  "r",
  "close",
  "move",
  "flip",
  "turn",
  "repeat",
  "clear",
  "only",
  "soft",
  "fine",
  "inside",
  "scale",
]);

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const numbers = (value: unknown, count: number): value is number[] =>
  Array.isArray(value) && value.length === count && value.every(isNumber);
const onGrid = (value: number) => Math.abs(value * 4 - Math.round(value * 4)) < 1e-6;

/** The subpaths of one piece of geometry. Reports what is wrong with it, and then returns none. */
function build(source: Geometry, report: (problem: string) => void): Subpath[] {
  const grid = (values: readonly number[]) => {
    const off = values.filter((value) => !onGrid(value));
    if (off.length > 0) {
      report(`${off.join(", ")} is off the grid: use quarter units (.0, .25, .5, .75)`);
    }
  };
  for (const [kind, count] of Object.entries(sizes)) {
    const value = source[kind as keyof typeof sizes];
    if (value !== undefined && !numbers(value, count)) {
      report(`${kind} needs ${count} numbers, as docs/icons.md shows`);
      return [];
    }
  }
  if (source.circle) {
    grid(source.circle);
    return [circle(...source.circle)];
  }
  if (source.ellipse) {
    grid(source.ellipse);
    return [ellipse(...source.ellipse)];
  }
  if (source.rect) {
    grid(source.rect);
    return [rect(...source.rect)];
  }
  if (source.line) {
    grid(source.line);
    const [x1, y1, x2, y2] = source.line;
    return [
      polyline(
        [
          [x1, y1],
          [x2, y2],
        ],
        0,
        false,
      ),
    ];
  }
  if (source.arc) {
    const [cx, cy, r, from, to] = source.arc;
    grid([cx, cy, r]);
    if (to === from || Math.abs(to - from) >= 360) {
      report("an arc goes less than all the way round: use circle for a whole one");
      return [];
    }
    const start = (from * Math.PI) / 180;
    const sweep = ((to - from) * Math.PI) / 180;
    return [{ segments: [arc([cx, cy], r, start, sweep)], closed: false }];
  }
  if (source.letters) {
    const [word, x, y, height] = source.letters;
    if (typeof word !== "string" || !isNumber(x) || !isNumber(y)) {
      report('letters needs a word, x and y: ["PDF", 12, 14.25]');
      return [];
    }
    grid([x, y]);
    if (height !== undefined && !letterHeights.includes(height)) {
      report("letters are 6 high, or 7.5 for one or two in a frame");
      return [];
    }
    for (const char of new Set(word.toUpperCase())) {
      if (!letterSigns.includes(char)) report(`there is no small "${char}": see letters.ts`);
    }
    return letters(word, x, y, height);
  }
  const { r = 0 } = source;
  const even = source.polygon
    ? polygonCorners(...source.polygon)
    : source.star
      ? starCorners(...source.star)
      : source.cog && cogCorners(...source.cog);
  if (even) {
    grid([...(source.polygon ?? source.star ?? source.cog ?? []), r]);
    if (crampedSides(even, r, true).length > 0) {
      report(`its sides are too short for corners of ${r}: make r smaller`);
    }
    return [polyline(even, r, true)];
  }
  if (source.points) {
    const { points, close = false } = source;
    const good =
      Array.isArray(points) &&
      points.length >= (close ? 3 : 2) &&
      points.every((point) => numbers(point, 2) || numbers(point, 3));
    if (!good || !isNumber(r)) {
      report("points needs a list of [x, y] or [x, y, radius], at least two (three if closed)");
      return [];
    }
    grid([...points.flat(), r]);
    for (const side of crampedSides(points, r, close)) {
      report(`the corners at both ends of ${side} need more room: make r smaller there`);
    }
    return [polyline(points, r, close)];
  }
  if (typeof source.path === "string") {
    try {
      const commands = pathCommands(source.path);
      grid(
        commands.flatMap(({ command, values }) =>
          // An arc's third to fifth number are an angle and two switches.
          command.toUpperCase() === "A" ? values.filter((_, i) => i < 2 || i > 4) : values,
        ),
      );
      return parsePath(source.path);
    } catch (error) {
      report(`the path can't be read: ${(error as Error).message}`);
    }
  }
  return [];
}

function placing(source: Placing): Matrix[] {
  const steps: Matrix[] = [];
  if (source.flip) steps.push(flipped(source.flip));
  if (source.turn !== undefined) {
    steps.push(typeof source.turn === "number" ? turned(source.turn) : turned(...source.turn));
  }
  if (source.move) steps.push(moved(...source.move));
  return steps;
}
const leavesGrid = ({ turn }: Placing) =>
  turn !== undefined && (typeof turn === "number" ? turn : turn[0]) % 90 !== 0;

const place = (subpaths: Subpath[], steps: Matrix[]) => steps.reduce(transform, subpaths);

/** Reads JSON, or says why it can't be read. */
function readJson(file: string): { value?: unknown; problem?: string } {
  try {
    return { value: JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    return { problem: `not valid JSON: ${(error as Error).message}` };
  }
}

/** Turns a list of shapes into shapes with a role, with the parts they name written out. */
function expand(
  sources: unknown,
  folder: string,
  parts: string[],
  report: (problem: string) => void,
): Shape[] {
  if (!Array.isArray(sources) || sources.length === 0) {
    report('"shapes" needs a list with at least one shape');
    return [];
  }
  return (sources as ShapeSource[]).flatMap((source, index): Shape[] => {
    const say = (problem: string) => report(`shape ${index + 1}: ${problem}`);
    if (typeof source !== "object" || source === null) {
      say("not an object");
      return [];
    }
    for (const key of Object.keys(source)) {
      if (!known.has(key)) say(`"${key}" means nothing: see docs/icons.md for what does`);
    }
    const given = kinds.filter((kind) => source[kind] !== undefined);
    if (given.length !== 1) {
      say(`needs exactly one of ${kinds.join(", ")}`);
      return [];
    }
    if (source.role !== undefined && !roles.includes(source.role)) {
      say(`the role "${source.role}" doesn't exist: use ${roles.join(", ")}`);
      return [];
    }
    if (source.only !== undefined && source.only !== "lines" && source.only !== "solid") {
      say('"only" is "lines" or "solid"');
      return [];
    }
    const { turn, move, flip, repeat } = source;
    if (turn !== undefined && !isNumber(turn) && !numbers(turn, 3)) {
      say('"turn" is a number of degrees or [degrees, cx, cy]');
      return [];
    }
    if (move !== undefined && !(numbers(move, 2) && move.every(onGrid))) {
      say('"move" is [dx, dy] in quarter units');
      return [];
    }
    if (flip !== undefined && flip !== "x" && flip !== "y") {
      say('"flip" is "x" (left and right change places) or "y"');
      return [];
    }
    if (repeat !== undefined && !(numbers(repeat, 3) && Number.isInteger(repeat[0]))) {
      say('"repeat" is [how many, cx, cy]');
      return [];
    }
    if (source.scale !== undefined) {
      if (source.part === undefined) {
        say('"scale" is for a part: draw the shape itself larger');
        return [];
      }
      if (!isNumber(source.scale) || source.scale < 1 || source.scale > 1.5) {
        say('"scale" is a number from 1 to 1.5');
        return [];
      }
    }
    const steps = placing(source);
    if (source.scale) steps.unshift(scaled(source.scale, BADGE, BADGE));
    const copies = Array.from({ length: repeat?.[0] ?? 1 }, (_, copy) =>
      repeat && copy > 0
        ? [...steps, turned((360 / repeat[0]) * copy, repeat[1], repeat[2])]
        : steps,
    );
    const offGrid = leavesGrid(source) || (repeat !== undefined && 360 % (repeat[0] * 90) !== 0);
    const { clear: gap, only, soft, fine, inside } = source;
    if (soft !== undefined && soft !== true) say('"soft" is true, or left out');
    if (fine !== undefined && fine !== true) say('"fine" is true, or left out');
    if (inside !== undefined && (inside !== true || source.part === undefined || gap)) {
      say('"inside" is true, or left out, and is for a part that has no "clear"');
    }
    let clear: Shape["clear"];
    if (isNumber(gap)) clear = gap;
    else if (gap) clear = build(gap, say);

    if (source.part !== undefined) {
      const file = join(folder, "parts", `${source.part}.json`);
      if (parts.includes(source.part)) {
        say(`the part "${source.part}" contains itself`);
        return [];
      }
      if (!existsSync(file)) {
        say(
          `there is no part "${source.part}": the parts are the files of packages/ui/icons/parts`,
        );
        return [];
      }
      const { value, problem } = readJson(file);
      if (problem) {
        say(`the part "${source.part}" is ${problem}`);
        return [];
      }
      const inner = expand((value as PartSource).shapes, folder, [...parts, source.part], (text) =>
        say(`in the part "${source.part}", ${text}`),
      );
      return copies.flatMap((matrices) =>
        inner.map((shape): Shape => {
          // A gap given with the part replaces the part's own.
          const own = inside ? undefined : (clear ?? shape.clear);
          const kept = Array.isArray(own) ? place(own, matrices) : own;
          const { clear: _, ...rest } = shape;
          return {
            ...rest,
            role: source.role ?? (inside && shape.role === "line" ? "cut" : shape.role),
            subpaths: place(shape.subpaths, matrices),
            group: index,
            turned: shape.turned || offGrid,
            ...(kept !== undefined && { clear: kept }),
            ...(only && { only }),
            ...(soft && { soft }),
            ...(fine && { fine }),
          };
        }),
      );
    }

    if (!source.role) {
      say(`needs a role: ${roles.join(", ")}`);
      return [];
    }
    const subpaths = build(source, say);
    if (subpaths.length === 0) return [];
    if (source.letters && source.role !== "line" && source.role !== "cut") {
      say('letters are lines: give them the role "line", or "cut" on a body');
      return [];
    }
    if (source.role === "body" || source.role === "hole" || source.role === "dot") {
      if (subpaths.some((subpath) => !subpath.closed)) {
        say(`a ${source.role} is a closed shape: end the path with Z, or set "close": true`);
        return [];
      }
    }
    return copies.map(
      (matrices): Shape => ({
        role: source.role as Role,
        subpaths: place(subpaths, matrices),
        group: index,
        parts,
        turned: offGrid,
        ...(clear !== undefined && {
          clear: Array.isArray(clear) ? place(clear, matrices) : clear,
        }),
        ...(only && { only }),
        ...(soft && { soft }),
        ...((fine || source.letters) && { fine: true }),
        ...(source.letters && { word: source.letters[0].toUpperCase() }),
      }),
    );
  });
}

/** Makes a drawing out of what its file holds. */
export function drawing(value: unknown, id: string, folder = iconsFolder): Drawing {
  const problems: string[] = [];
  const report = (problem: string) => problems.push(problem);
  const source = (typeof value === "object" && value !== null ? value : {}) as DrawingSource;
  const fields = ["id", "title", "category", "tags", "mirror", "shapes", "allow"];
  for (const key of Object.keys(source)) {
    if (!fields.includes(key)) report(`"${key}" isn't a field: use ${fields.join(", ")}`);
  }
  if (source.id !== id) report(`"id" must be the file's name, "${id}"`);
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id)) {
    report("an id is plain words in kebab-case and starts with a letter: file-plus");
  }
  if (typeof source.title !== "string" || !/^[A-Z0-9]/.test(source.title)) {
    report('"title" says what the icon shows, with a capital: "File with plus"');
  }
  if (!(categories as readonly string[]).includes(source.category)) {
    report(`the category "${source.category}" doesn't exist: use ${categories.join(", ")}`);
  }
  const tags = Array.isArray(source.tags) ? source.tags : [];
  if (tags.length < 4 || tags.length > 10) {
    report(`${tags.length} tags: give four to ten words people would search for`);
  }
  for (const tag of tags) {
    if (typeof tag !== "string" || !/^[a-z0-9][a-z0-9 +&'-]*$/.test(tag)) {
      report(`the tag "${tag}" should be plain words in small letters`);
    }
  }
  if (new Set(tags).size < tags.length) report("a tag is there twice");
  if (source.mirror !== undefined && source.mirror !== true) {
    report('"mirror" is true, or left out');
  }
  const allowed = source.allow ?? {};
  for (const [name, reason] of Object.entries(allowed)) {
    if (typeof reason !== "string" || reason.length < 8) {
      report(`"allow" needs the reason why "${name}" doesn't hold here`);
    }
  }
  const shapes = expand(source.shapes, folder, [], report);
  return {
    id,
    title: source.title ?? id,
    category: source.category ?? "",
    tags,
    ...(source.mirror === true && { mirror: true }),
    allow: allowed,
    shapes,
    problems,
    listed: Array.isArray(source.shapes) ? source.shapes.length : 0,
  };
}

/** Reads one drawing, and nothing but the parts it names. */
export function readDrawing(id: string, folder = iconsFolder): Drawing {
  const file = join(folder, `${id}.json`);
  if (!existsSync(file)) {
    return { ...drawing({}, id, folder), problems: [`there is no file ${id}.json`] };
  }
  const { value, problem } = readJson(file);
  if (problem) return { ...drawing({}, id, folder), problems: [problem] };
  return drawing(value, id, folder);
}
