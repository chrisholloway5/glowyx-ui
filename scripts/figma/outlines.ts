/** Lines around a box that no frame of Figma has: round corners that are wider than high, and gaps. */
import type { Rect } from "./page/read.ts";

type Oval = readonly [across: number, down: number];
/** Top left, top right, bottom right, bottom left. */
export type Ovals = readonly [Oval, Oval, Oval, Oval];
/** Top, right, bottom, left. */
type Weights = readonly [number, number, number, number];

/** A piece of the way round a box with the clock: where it begins, and how it goes on. */
interface Step {
  has: boolean;
  from: Oval;
  way: string;
}

const line = (x: number, y: number) => `L ${x} ${y}`;
const bend = ([across, down]: Oval, x: number, y: number) =>
  across > 0 && down > 0 ? `A ${across} ${down} 0 0 1 ${x} ${y}` : line(x, y);

/** The way round, begun at the upper left corner. A side that has no line takes its corners with it. */
function steps([x, y, width, height]: Rect, corners: Ovals, sides: readonly boolean[]): Step[] {
  const [tl, tr, br, bl] = corners;
  const [right, bottom] = [x + width, y + height];
  const [top = true, end = true, base = true, start = true] = sides;
  return [
    { has: start && top, from: [x, y + tl[1]], way: bend(tl, x + tl[0], y) },
    { has: top, from: [x + tl[0], y], way: line(right - tr[0], y) },
    { has: top && end, from: [right - tr[0], y], way: bend(tr, right, y + tr[1]) },
    { has: end, from: [right, y + tr[1]], way: line(right, bottom - br[1]) },
    { has: end && base, from: [right, bottom - br[1]], way: bend(br, right - br[0], bottom) },
    { has: base, from: [right - br[0], bottom], way: line(x + bl[0], bottom) },
    { has: base && start, from: [x + bl[0], bottom], way: bend(bl, x, bottom - bl[1]) },
    { has: start, from: [x, bottom - bl[1]], way: line(x, y + tl[1]) },
  ];
}

/** A box with corners of any width and height, as a path. */
export function ovalPath(box: Rect, corners: Ovals): string {
  const all = steps(box, corners, []);
  const [x, y] = all[0]?.from ?? [0, 0];
  return `M ${x} ${y} ${all.map(({ way }) => way).join(" ")} Z`;
}

/**
 * The middle of the line around a box, open where a side has none and where `gap` breaks the upper side,
 * as a browser breaks it for the words of a legend.
 */
export function linePath(
  [x, y, width, height]: Rect,
  corners: Ovals,
  weights: Weights,
  gap?: readonly [from: number, to: number],
): string {
  const [top, right, bottom, left] = weights.map((weight) => weight / 2) as unknown as Weights;
  const within: Rect = [x + left, y + top, width - left - right, height - top - bottom];
  const less = ([across, down]: Oval, side: number, end: number): Oval => [
    Math.max(0, across - side),
    Math.max(0, down - end),
  ];
  const [tl, tr, br, bl] = corners;
  const inner: Ovals = [
    less(tl, left, top),
    less(tr, right, top),
    less(br, right, bottom),
    less(bl, left, bottom),
  ];
  const sides = weights.map((weight) => weight > 0);
  if (sides.every(Boolean) && !gap) return ovalPath(within, inner);
  const all = steps(within, inner, sides);
  const [, upper] = all;
  if (gap && upper?.has) {
    const [level, ends] = [within[1], within[0] + within[2] - inner[1][0]];
    const [from, to] = [Math.max(gap[0], upper.from[0]), Math.min(gap[1], ends)];
    all.splice(
      1,
      1,
      { ...upper, way: line(from, level) },
      { has: false, from: [from, level], way: "" },
      { has: true, from: [to, level], way: line(ends, level) },
    );
  }
  // It begins behind a gap, so that what hangs together is one line.
  const open = all.findIndex(({ has }) => !has);
  const parts: string[] = [];
  let draws = false;
  for (const { has, from, way } of [...all.slice(open), ...all.slice(0, open)]) {
    if (has) parts.push(...(draws ? [] : [`M ${from[0]} ${from[1]}`]), way);
    draws = has;
  }
  return parts.join(" ");
}
