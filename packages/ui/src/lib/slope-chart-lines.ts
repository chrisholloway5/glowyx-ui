import { spreadLabels } from "./chart-layout.js";
import { linePath, type Point, round } from "./chart-utils.js";

// The ways of Slope Chart's lines, and which of their names have room. No state, no DOM.

/** A line's place on each upright axis, in percent from the top. Null where it has no value. */
export type SlopeLine = readonly (number | null)[];

/** The pieces of a line between the axes on which it has a value. `gap` is one that passes over an axis without one. */
function piecesOf(
  xs: readonly number[],
  line: SlopeLine,
): { from: Point; to: Point; gap: boolean }[] {
  const pieces: { from: Point; to: Point; gap: boolean }[] = [];
  let before = -1;
  line.forEach((y, i) => {
    if (y === null) return;
    if (before >= 0) {
      const from = { x: xs[before] as number, y: line[before] as number };
      pieces.push({ from, to: { x: xs[i] as number, y }, gap: i - before > 1 });
    }
    before = i;
  });
  return pieces;
}

/** A line as two paths: what joins neighbouring axes, and what passes over one without a value. */
export function slopePaths(
  xs: readonly number[],
  line: SlopeLine,
): { solid: string; dashed: string } {
  const path = (gaps: boolean) =>
    piecesOf(xs, line)
      .filter(({ gap }) => gap === gaps)
      .map(({ from, to }) => linePath([from, to], "linear"))
      .join("");
  return { solid: path(false), dashed: path(true) };
}

/** The point halfway along a line, where its tooltip points. Null for one without any value. */
export function slopeMiddle(xs: readonly number[], line: SlopeLine): Point | null {
  const pieces = piecesOf(xs, line);
  const [first, last] = [pieces[0], pieces[pieces.length - 1]];
  if (!first || !last) {
    const only = line.findIndex((y) => y !== null);
    return only < 0 ? null : { x: xs[only] as number, y: line[only] as number };
  }
  const x = (first.from.x + last.to.x) / 2;
  const { from, to } = pieces.find((piece) => piece.to.x >= x) ?? last;
  return { x: round(x), y: round(from.y + ((x - from.x) / (to.x - from.x)) * (to.y - from.y)) };
}

/**
 * The line nearest to a pointer, no further away than `reach` pixels. The distance is that to the line itself, across it:
 * straight down, a steep line would be out of reach although the pointer all but touches it.
 */
export function nearestSlope(
  { x, y, width, height }: { x: number; y: number; width: number; height: number },
  xs: readonly number[],
  lines: readonly SlopeLine[],
  reach = 24,
): number | null {
  let nearest: number | null = null;
  let least = reach;
  lines.forEach((line, i) => {
    const pieces = piecesOf(xs, line);
    const only = pieces.length === 0 ? slopeMiddle(xs, line) : null;
    for (const { from, to } of only ? [{ from: only, to: only }] : pieces) {
      const [ax, ay] = [(from.x / 100) * width, (from.y / 100) * height];
      const [dx, dy] = [(to.x / 100) * width - ax, (to.y / 100) * height - ay];
      const length = dx * dx + dy * dy;
      const part = length > 0 ? ((x - ax) * dx + (y - ay) * dy) / length : 0;
      const at = Math.min(1, Math.max(0, part));
      const distance = Math.hypot(ax + at * dx - x, ay + at * dy - y);
      if (distance < least) [nearest, least] = [i, distance];
    }
  });
  return nearest;
}

/** Which labels stay where not all have room: the weightiest, each as high as `heights` says. */
export function keptLabels(
  heights: readonly number[],
  weights: readonly number[],
  room: number,
): ReadonlySet<number> {
  const kept = new Set<number>();
  let used = 0;
  const weight = (i: number) => weights[i] ?? 0;
  const order = heights.map((_, i) => i);
  // Not a subtraction: two that must stay weigh infinitely much.
  order.sort((a, b) => (weight(a) === weight(b) ? a - b : weight(a) < weight(b) ? 1 : -1));
  for (const i of order) {
    const height = heights[i] as number;
    if (kept.size > 0 && used + height > room) continue;
    used += height;
    kept.add(i);
  }
  return kept;
}

/** Where labels stand that would like to be at `wishes`, in pixels: those kept apart from each other, the rest as asked. */
export function spreadKept(
  wishes: readonly number[],
  heights: readonly number[],
  kept: ReadonlySet<number>,
  height: number,
): number[] {
  const tops = [...wishes];
  const shown = wishes.map((_, i) => i).filter((i) => kept.has(i));
  const spread = spreadLabels(
    shown.map((i) => wishes[i] as number),
    shown.map((i) => heights[i] as number),
    height,
  );
  shown.forEach((i, n) => {
    tops[i] = spread[n] as number;
  });
  return tops;
}
