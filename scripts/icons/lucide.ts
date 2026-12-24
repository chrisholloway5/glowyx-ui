/**
 * Compares a drawing's lines with those of lucide's icons, which the components use. The set is
 * drawn from the things themselves: what comes too near to somebody else's drawing is drawn again.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { circle, ellipse, type Point, parsePath, rect, type Subpath, sample } from "./geometry.ts";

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

/** The traces of all of lucide's icons, kept in node_modules/.cache after the first time. */
export async function lucideTraces(): Promise<Map<string, Trace>> {
  if (traces) return traces;
  const require = createRequire(import.meta.url);
  const entry = require.resolve("lucide-react", {
    paths: [join(import.meta.dirname, "..", "..", "packages", "ui")],
  });
  const folder = entry.slice(0, entry.replaceAll("\\", "/").lastIndexOf("/dist/"));
  const { version } = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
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
  traces = new Map(found);
  // Written aside and renamed, because others may be starting at the same moment.
  mkdirSync(dirname(cache), { recursive: true });
  const aside = `${cache}.${process.pid}`;
  const rounded = (_: string, value: unknown) =>
    typeof value === "number" ? Math.round(value * 100) / 100 : value;
  writeFileSync(aside, JSON.stringify(found, rounded));
  renameSync(aside, cache);
  return traces;
}

const CELLS = 97;
/** How far each quarter unit of the grid is from a trace. */
function field(points: Trace): Float32Array {
  const near = new Float32Array(CELLS * CELLS).fill(99);
  for (const [px, py] of points) {
    const [cx, cy] = [Math.round(px * 4), Math.round(py * 4)];
    for (let y = Math.max(0, cy - 4); y <= Math.min(CELLS - 1, cy + 4); y++) {
      for (let x = Math.max(0, cx - 4); x <= Math.min(CELLS - 1, cx + 4); x++) {
        const away = Math.hypot(x / 4 - px, y / 4 - py);
        if (away < (near[y * CELLS + x] as number)) near[y * CELLS + x] = away;
      }
    }
  }
  return near;
}
/** The share of a trace that lies within half a unit of a field's lines. */
function shareOn(points: Trace, near: Float32Array): number {
  let on = 0;
  for (const [x, y] of points) {
    const [cx, cy] = [Math.round(x * 4), Math.round(y * 4)];
    const inside = cx >= 0 && cy >= 0 && cx < CELLS && cy < CELLS;
    if (inside && (near[cy * CELLS + cx] as number) <= 0.5) on++;
  }
  return on / points.length;
}

/** A trace moved and scaled to fill the grid, so that a drawing made smaller is still found. */
function fitted(points: Trace): Trace {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const size = Math.max(Math.max(...xs) - left, Math.max(...ys) - top) || 1;
  return points.map(([x, y]) => [2 + ((x - left) * 20) / size, 2 + ((y - top) * 20) / size]);
}

/** Collections seen before, with each trace also fitted to the grid. */
const views = new WeakMap<ReadonlyMap<string, Trace>, [name: string, asIs: Trace, fit: Trace][]>();

/** The icons of a collection that are nearest to a trace, the nearest first. */
export function nearest(points: Trace, others: ReadonlyMap<string, Trace>, count = 1): Likeness[] {
  if (points.length === 0) return [];
  let seen = views.get(others);
  if (!seen) {
    seen = Array.from(others, ([name, one]) => [name, one, fitted(one)]);
    views.set(others, seen);
  }
  const own = [points, fitted(points)] as const;
  const fields = own.map(field) as [Float32Array, Float32Array];
  const found: Likeness[] = [];
  for (const [name, asIs, fit] of seen) {
    const share = Math.max(
      ...([asIs, fit] as const).map((theirs, view) => {
        const near = fields[view] as Float32Array;
        // A few of their points tell most icons apart.
        const some = theirs.filter((_, index) => index % 8 === 0);
        if (shareOn(some, near) < 0.5) return 0;
        const one = shareOn(theirs, near);
        // Only worth looking the other way round when this way is near.
        return one > 0.6 ? Math.min(one, shareOn(own[view] as Trace, field(theirs))) : 0;
      }),
    );
    if (share > 0) found.push({ name, share });
  }
  return found.sort((a, b) => b.share - a.share).slice(0, count);
}
