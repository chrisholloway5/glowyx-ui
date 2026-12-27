/**
 * Compares a drawing's lines with those of lucide's icons, which the components use. The set is
 * drawn from the things themselves: what comes too near to somebody else's drawing is drawn again.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { circle, ellipse, type Point, parsePath, rect, type Subpath, sample } from "./geometry.ts";
import { asideOf } from "./kept.ts";

/** Points along an icon's lines, half a unit apart. */
export type Trace = Point[];
export interface Likeness {
  name: string;
  /** The share of the lines that lie on one another, the smaller of the two icons' shares. */
  share: number;
}

export const trace = (subpaths: readonly Subpath[]): Trace =>
  subpaths.flatMap((subpath) => sample(subpath, 0.5));

type Node = [tag: string, attributes: Record<string, string>];

/** An icon's SVG elements as subpaths. */
export function nodeSubpaths(nodes: readonly Node[]): Subpath[] {
  return nodes.flatMap(([tag, attributes]) => {
    const n = (name: string) => Number(attributes[name] ?? 0);
    if (tag === "path") return parsePath(attributes.d ?? "");
    if (tag === "circle") return [circle(n("cx"), n("cy"), n("r"))];
    if (tag === "ellipse") return [ellipse(n("cx"), n("cy"), n("rx"), n("ry"))];
    if (tag === "rect") {
      return [rect(n("x"), n("y"), n("width"), n("height"), n("rx") || n("ry"))];
    }
    if (tag === "line") return parsePath(`M${n("x1")} ${n("y1")}L${n("x2")} ${n("y2")}`);
    if (tag === "polyline" || tag === "polygon") {
      return parsePath(`M${attributes.points}${tag === "polygon" ? "Z" : ""}`);
    }
    return [];
  });
}

let traces: Map<string, Trace> | undefined;

/** Where lucide's package is installed. */
function lucideFolder(): string {
  const require = createRequire(import.meta.url);
  const entry = require.resolve("lucide-react", {
    paths: [join(import.meta.dirname, "..", "..", "packages", "ui")],
  });
  return entry.slice(0, entry.replaceAll("\\", "/").lastIndexOf("/dist/"));
}
export function lucideVersion(folder = lucideFolder()): string {
  return JSON.parse(readFileSync(join(folder, "package.json"), "utf8")).version;
}

/** The traces of all of lucide's icons, kept in node_modules/.cache after the first time. */
export async function lucideTraces(): Promise<Map<string, Trace>> {
  if (traces) return traces;
  const folder = lucideFolder();
  const version = lucideVersion(folder);
  const cache = join(folder, "..", ".cache", "glowyx-icons", `lucide-${version}.json`);
  if (existsSync(cache)) {
    traces = new Map(JSON.parse(readFileSync(cache, "utf8")) as [string, Trace][]);
    return traces;
  }
  const index = readFileSync(join(folder, "dist", "esm", "lucide-react.mjs"), "utf8");
  const files = new Set(
    Array.from(index.matchAll(/["']\.\/icons\/([\w-]+)\.mjs["']/g), ([, name]) => name as string),
  );
  const read = await Promise.all(
    [...files].map(async (name) => {
      const module = await import(
        pathToFileURL(join(folder, "dist", "esm", "icons", `${name}.mjs`)).href
      );
      const nodes = module.__iconData?.node as Node[] | undefined;
      return nodes ? ([name, trace(nodeSubpaths(nodes))] as [string, Trace]) : undefined;
    }),
  );
  const found = read.filter((one) => one !== undefined);
  if (found.length < 1000) throw new Error("lucide's icons couldn't be read: has it changed?");
  const rounded = (_: string, value: unknown) =>
    typeof value === "number" ? Math.round(value * 100) / 100 : value;
  const text = JSON.stringify(found, rounded);
  // Read from the text, so that the first run comes to the same results as all others.
  traces = new Map(JSON.parse(text) as [string, Trace][]);
  // Written aside and renamed, because others may be starting at the same moment.
  mkdirSync(dirname(cache), { recursive: true });
  const aside = asideOf(cache);
  writeFileSync(aside, text);
  renameSync(aside, cache);
  return traces;
}

const CELLS = 97;
/** Which quarter units of the grid lie within half a unit of a trace: 1 for each that does. */
function field(points: Trace): Uint8Array {
  const near = new Uint8Array(CELLS * CELLS);
  for (const [px, py] of points) {
    const [cx, cy] = [Math.round(px * 4), Math.round(py * 4)];
    for (let y = Math.max(0, cy - 3); y <= Math.min(CELLS - 1, cy + 3); y++) {
      for (let x = Math.max(0, cx - 3); x <= Math.min(CELLS - 1, cx + 3); x++) {
        const [dx, dy] = [x / 4 - px, y / 4 - py];
        if (dx * dx + dy * dy <= 0.25 + 3e-8) near[y * CELLS + x] = 1;
      }
    }
  }
  return near;
}
/** The field's cell under each point of a trace, or the one after the last where a point lies outside. */
const cellsOf = (points: Trace) =>
  Uint16Array.from(points, ([x, y]) => {
    const [cx, cy] = [Math.round(x * 4), Math.round(y * 4)];
    return cx >= 0 && cy >= 0 && cx < CELLS && cy < CELLS ? cy * CELLS + cx : CELLS * CELLS;
  });
/** The share of a trace that lies on a field, or of every `step`th of its points. */
function shareOn(cells: Uint16Array, near: Uint8Array, step = 1): number {
  let on = 0;
  for (let at = 0; at < cells.length; at += step) on += near[cells[at] as number] ?? 0;
  return on / Math.ceil(cells.length / step);
}

/** A trace moved and scaled to fill the grid, so that a drawing made smaller is still found. */
function fitted(points: Trace): Trace {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const size = Math.max(Math.max(...xs) - left, Math.max(...ys) - top) || 1;
  return points.map(([x, y]) => [2 + ((x - left) * 20) / size, 2 + ((y - top) * 20) / size]);
}

/** One way to look at a trace, as it is or fitted, with what comparing it takes. */
class View {
  readonly cells: Uint16Array;
  readonly #points: Trace;
  #field: Uint8Array | undefined;
  constructor(points: Trace) {
    this.#points = points;
    this.cells = cellsOf(points);
  }
  /** Worked out when it is asked for: most icons are told apart without theirs. */
  get field(): Uint8Array {
    this.#field ??= field(this.#points);
    return this.#field;
  }
}
const viewsOf = (points: Trace) => [new View(points), new View(fitted(points))] as const;

/** Collections seen before, with both views of each trace. */
const views = new WeakMap<
  ReadonlyMap<string, Trace>,
  [name: string, both: ReturnType<typeof viewsOf>][]
>();

/** The icons of a collection that are nearest to a trace, the nearest first. */
export function nearest(points: Trace, others: ReadonlyMap<string, Trace>, count = 1): Likeness[] {
  if (points.length === 0) return [];
  let seen = views.get(others);
  if (!seen) {
    seen = Array.from(others, ([name, one]) => [name, viewsOf(one)]);
    views.set(others, seen);
  }
  const own = viewsOf(points);
  const found: Likeness[] = [];
  for (const [name, both] of seen) {
    let share = 0;
    both.forEach((theirs, at) => {
      const mine = own[at] as View;
      // A few of their points tell most icons apart.
      if (shareOn(theirs.cells, mine.field, 8) < 0.5) return;
      const one = shareOn(theirs.cells, mine.field);
      // Only worth looking the other way round when this way is near.
      if (one > 0.6) share = Math.max(share, Math.min(one, shareOn(mine.cells, theirs.field)));
    });
    if (share > 0) found.push({ name, share });
  }
  return found.sort((a, b) => b.share - a.share).slice(0, count);
}
