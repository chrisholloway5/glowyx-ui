/** Paths as Figma reads them: M, L, C and Z in absolute numbers, with one space between all parts. */
import {
  lengthOf,
  type Matrix,
  type Point,
  parsePath,
  pointAt,
  type Segment,
  type Subpath,
  slice,
  subpathLength,
  transform,
} from "../icons/geometry.ts";

export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const QUARTER = Math.PI / 2;

/** Arcs as cubic curves, a quarter of a circle each at most. */
function curves(segment: Segment): Segment[] {
  if (segment.kind !== "arc") return [segment];
  const { center, radius, sweep, start } = segment;
  const count = Math.max(1, Math.ceil(Math.abs(sweep) / QUARTER - 1e-6));
  return Array.from({ length: count }, (_, at): Segment => {
    const [a0, a1] = [start + (sweep * at) / count, start + (sweep * (at + 1)) / count];
    const reach = (4 / 3) * Math.tan((a1 - a0) / 4) * radius;
    const on = (angle: number): Point => [
      center[0] + radius * Math.cos(angle),
      center[1] + radius * Math.sin(angle),
    ];
    const from = at === 0 ? segment.from : on(a0);
    const to = at === count - 1 ? segment.to : on(a1);
    return {
      kind: "cubic",
      from,
      c1: [from[0] - Math.sin(a0) * reach, from[1] + Math.cos(a0) * reach],
      c2: [to[0] + Math.sin(a1) * reach, to[1] - Math.cos(a1) * reach],
      to,
    };
  });
}

/** Where a cubic curve turns back along one axis. */
function turns(p0: number, p1: number, p2: number, p3: number): number[] {
  const a = -p0 + 3 * p1 - 3 * p2 + p3;
  const b = 2 * (p0 - 2 * p1 + p2);
  const c = p1 - p0;
  const found =
    Math.abs(a) < 1e-9
      ? Math.abs(b) < 1e-9
        ? []
        : [-c / b]
      : [1, -1].map((sign) => (-b + sign * Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a));
  return found.filter((t) => t > 0 && t < 1);
}

/** How far some subpaths reach, along their curves and not only their points. */
export function boundsOf(subpaths: readonly Subpath[]): Bounds {
  const bounds: Bounds = {
    left: Number.POSITIVE_INFINITY,
    top: Number.POSITIVE_INFINITY,
    right: Number.NEGATIVE_INFINITY,
    bottom: Number.NEGATIVE_INFINITY,
  };
  const add = ([x, y]: Point) => {
    bounds.left = Math.min(bounds.left, x);
    bounds.right = Math.max(bounds.right, x);
    bounds.top = Math.min(bounds.top, y);
    bounds.bottom = Math.max(bounds.bottom, y);
  };
  for (const segment of subpaths.flatMap(({ segments }) => segments.flatMap(curves))) {
    add(segment.from);
    add(segment.to);
    if (segment.kind !== "cubic") continue;
    const { from, c1, c2, to } = segment;
    for (const axis of [0, 1] as const)
      for (const t of turns(from[axis], c1[axis], c2[axis], to[axis])) add(pointAt(segment, t));
  }
  return bounds;
}

const short = (x: number) => String(Math.round(x * 1000) / 1000 + 0);

/** Path data of subpaths, moved so far. */
export function pathData(subpaths: readonly Subpath[], dx = 0, dy = 0): string {
  const point = ([x, y]: Point) => `${short(x + dx)} ${short(y + dy)}`;
  return subpaths
    .map(({ segments, closed }) => {
      const drawn = segments.flatMap(curves);
      const [first] = drawn;
      if (!first) return "";
      // Closing draws the last straight side.
      const last = drawn.at(-1);
      const sides =
        closed && drawn.length > 1 && last?.kind === "line" && point(last.to) === point(first.from)
          ? drawn.slice(0, -1)
          : drawn;
      const words = sides.map((segment) =>
        segment.kind === "cubic"
          ? `C ${point(segment.c1)} ${point(segment.c2)} ${point(segment.to)}`
          : `L ${point(segment.to)}`,
      );
      return [`M ${point(first.from)}`, ...words, ...(closed ? ["Z"] : [])].join(" ");
    })
    .filter(Boolean)
    .join(" ");
}

/** The subpaths of path data, moved, turned or stretched. A stretched arc is no arc, so it is a curve before. */
export const moved = (data: string, matrix: Matrix): Subpath[] =>
  transform(
    parsePath(data).map(({ segments, closed }) => ({ segments: segments.flatMap(curves), closed })),
    matrix,
  );

/** The part of an open or closed line between two lengths along it. */
function part({ segments }: Subpath, from: number, to: number): Subpath {
  let gone = 0;
  const found: Segment[] = [];
  for (const segment of segments) {
    const long = lengthOf(segment);
    const [start, end] = [Math.max(0, from - gone), Math.min(long, to - gone)];
    if (long > 0 && end - start > 1e-6) found.push(slice(segment, start / long, end / long));
    gone += long;
  }
  return { segments: found, closed: false };
}

/** More dashes than this are a pattern along a line, and no arc of a ring or a stretch of a way. */
const FEW = 6;

/**
 * The dashes of a line as lines of their own. Figma has a pattern too, but it always begins where the
 * line does, so a ring that is filled to a part would begin elsewhere. Undefined where the pattern will do.
 */
export function dashed(
  subpaths: readonly Subpath[],
  { pattern, offset }: { pattern: readonly number[]; offset: number },
): Subpath[] | undefined {
  const period = pattern.reduce((sum, dash) => sum + dash, 0);
  if (period <= 0) return undefined;
  const begins = ((offset % period) + period) % period;
  const count = Math.max(...subpaths.map((one) => subpathLength(one) / period));
  const isPattern = begins < 0.01 || period - begins < 0.01 || count > 50;
  if (count * (pattern.length / 2) > FEW && isPattern) return undefined;
  return subpaths.flatMap((subpath) => {
    const long = subpathLength(subpath);
    const found: [number, number][] = [];
    for (let at = -begins; at < long; ) {
      for (const [index, dash] of pattern.entries()) {
        const [from, to] = [Math.max(0, at), Math.min(long, at + dash)];
        const last = found.at(-1);
        if (index % 2 === 0 && to - from > 1e-3) {
          if (last && from - last[1] < 1e-3) last[1] = to;
          else found.push([from, to]);
        }
        at += dash;
      }
    }
    const [only] = found;
    if (found.length === 1 && only && only[0] < 1e-3 && long - only[1] < 1e-3) return [subpath];
    return found.map(([from, to]) => part(subpath, from, to));
  });
}

/** A browser fills an open line as if it were closed. Figma doesn't. */
export const closeAll = (subpaths: readonly Subpath[]): Subpath[] =>
  subpaths.map(({ segments }) => ({ segments, closed: true }));
