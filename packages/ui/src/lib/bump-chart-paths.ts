import { type ChartCurve, curvePath, layerPaths } from "./chart-shapes.js";
import { round } from "./chart-utils.js";

// The ways of Bump Chart's lines and ribbons, in percent of the plot. No state, no DOM.

/** The two edges of a line or a ribbon at each row, in percent from the top. A line has twice the same. */
export interface BumpEdges {
  upper: readonly (number | null)[];
  lower: readonly (number | null)[];
}

/** A stretch between a row and the next, on which something leaves or comes back. */
export interface BumpStub {
  /** The place of the row before it in the list of rows. */
  at: number;
  d: string;
}

export interface BumpPaths {
  /** All stretches between two rows that both have a place. */
  line: string;
  leaves: readonly BumpStub[];
  comes: readonly BumpStub[];
}

/** The paths of one line, or with `ribbon` of one ribbon. Without a place it is at the lower edge, on its way out. */
export function bumpPaths(
  xs: readonly number[],
  { upper, lower }: BumpEdges,
  curve: ChartCurve,
  ribbon: boolean,
): BumpPaths {
  const points = (list: BumpEdges["upper"], from: number, to: number) =>
    xs.slice(from, to + 1).map((x, i) => ({ x, y: list[from + i] ?? 100 }));
  const path = (from: number, to: number) =>
    ribbon
      ? (layerPaths([{ upper: points(upper, from, to), lower: points(lower, from, to) }], curve)[0]
          ?.band ?? "")
      : curvePath(points(upper, from, to), curve);
  const has = (i: number) => (upper[i] ?? null) !== null;
  let line = "";
  const leaves: BumpStub[] = [];
  const comes: BumpStub[] = [];
  let start = -1;
  xs.forEach((_, i) => {
    if (!has(i)) return;
    if (!has(i - 1)) {
      start = i;
      if (i > 0) comes.push({ at: i - 1, d: path(i - 1, i) });
    }
    if (has(i + 1)) return;
    if (i > start) line += path(start, i);
    if (i < xs.length - 1) leaves.push({ at: i, d: path(i, i + 1) });
  });
  return { line, leaves, comes };
}

/** What lets the stubs between two places fade: from the row with a place to the one without. */
export function fadeMask(full: number, gone: number): string {
  const stops = [`#000 ${round(full)}%`, `transparent ${round(gone + (full - gone) * 0.15)}%`];
  if (full > gone) stops.reverse();
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

/**
 * Which line lies nearest to a place, no further from it than `reach`: `across` in percent, and `down`, `reach` and
 * `height` in pixels. A place on a ribbon is at no distance from it. Between two rows the lines are where they are drawn.
 */
export function nearestLine(
  { across, down, height, reach }: { across: number; down: number; height: number; reach: number },
  xs: readonly number[],
  lines: readonly BumpEdges[],
  curve: ChartCurve,
): number | null {
  if (xs.length === 0 || down < 0 || down > height) return null;
  const next = xs.findIndex((x) => x >= across);
  const right = next < 0 ? xs.length - 1 : next;
  const left = Math.max(0, right - 1);
  const [from, to] = [xs[left] as number, xs[right] as number];
  const part = to > from ? Math.min(1, Math.max(0, (across - from) / (to - from))) : 0;
  const way = curve === "linear" ? part : part * part * (3 - 2 * part);
  let nearest: number | null = null;
  let least = reach;
  lines.forEach((line, i) => {
    const [top, bottom] = [line.upper, line.lower].map((edge) => {
      const [a, b] = [edge[left] ?? null, edge[right] ?? null];
      if (a === null && b === null) return Number.NaN;
      // Where it leaves or comes, it is there for the half of the way that can be seen.
      if (a === null || b === null) {
        return (a === null) === part > 0.5 ? (((a ?? b) as number) * height) / 100 : Number.NaN;
      }
      return ((a * (1 - way) + b * way) * height) / 100;
    }) as [number, number];
    const distance = Math.max(0, top - down, down - bottom);
    if (distance < least) [nearest, least] = [i, distance];
  });
  return nearest;
}
