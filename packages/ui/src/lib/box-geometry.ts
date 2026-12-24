/** A rectangle, in any unit: pixels, or parts of a picture from 0 to 1. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The side or corner that is dragged, as a compass names it: `"n"` is the top, `"se"` the lower right. */
export type BoxHandle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/** What a box has to stay in. A picture's own size will do: it then starts at 0. */
interface Bounds {
  x?: number | undefined;
  y?: number | undefined;
  width: number;
  height: number;
}

interface ResizeOptions {
  bounds: Bounds;
  /** Width divided by height. Without it, both sides are free. */
  ratio?: number | undefined;
  minWidth?: number | undefined;
  minHeight?: number | undefined;
  maxWidth?: number | undefined;
  maxHeight?: number | undefined;
}

/**
 * To a millionth, which takes out the noise of floating point, so that a box moved there and back
 * equals itself, and is still fine enough for boxes measured from 0 to 1. `+ 0` turns -0 into 0.
 */
const round = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

const between = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const isRatio = (ratio: number | undefined): ratio is number =>
  ratio !== undefined && ratio > 0 && Number.isFinite(ratio);

/** Pulls a box into its bounds. One that is too large is cut to their size. */
export function clampBox(box: Box, { x = 0, y = 0, width, height }: Bounds): Box {
  const w = between(box.width, 0, width);
  const h = between(box.height, 0, height);
  return {
    x: round(between(box.x, x, x + width - w)),
    y: round(between(box.y, y, y + height - h)),
    width: round(w),
    height: round(h),
  };
}

/** Moves a box and stops at the bounds. */
export function moveBox(box: Box, dx: number, dy: number, bounds: Bounds): Box {
  return clampBox({ ...box, x: box.x + dx, y: box.y + dy }, bounds);
}

/** One axis of a box that is resized. */
interface Axis {
  start: number;
  size: number;
  /** 1 when the far side is dragged, -1 the near one, 0 neither. */
  side: number;
  /** The most it can be with its other side where it is. */
  room: number;
  min: number;
  max: number;
}

function axisOf(
  start: number,
  size: number,
  side: number,
  from: number,
  length: number,
  min = 0,
  max = Number.POSITIVE_INFINITY,
): Axis {
  const room = side > 0 ? from + length - start : side < 0 ? start + size - from : length;
  return { start, size, side, room, min, max };
}

/** Where the axis starts once it has a new size: its other side stays, or else its middle. */
function startOf({ start, size, side }: Axis, next: number, from: number, length: number): number {
  if (side > 0) return start;
  if (side < 0) return start + size - next;
  return between(start + (size - next) / 2, from, from + length - next);
}

/**
 * Drags one side or corner of a box. The opposite side never moves, also when a limit is reached.
 * Give it the box as it was when the drag began and the whole way since then: from step to step, what
 * went past a limit would be lost.
 *
 * With a `ratio` a corner follows the pointer along its diagonal, and a side takes the other two with
 * it, evenly while there is room. The bounds win over the smallest size, and that over the largest.
 */
export function resizeBox(
  box: Box,
  handle: BoxHandle,
  dx: number,
  dy: number,
  { bounds, ratio, minWidth, minHeight, maxWidth, maxHeight }: ResizeOptions,
): Box {
  const { x: left = 0, y: top = 0 } = bounds;
  const old = clampBox(box, bounds);
  const sideX = handle.includes("e") ? 1 : handle.includes("w") ? -1 : 0;
  const sideY = handle.includes("s") ? 1 : handle.includes("n") ? -1 : 0;
  const x = axisOf(old.x, old.width, sideX, left, bounds.width, minWidth, maxWidth);
  const y = axisOf(old.y, old.height, sideY, top, bounds.height, minHeight, maxHeight);
  let width = old.width + sideX * dx;
  let height = old.height + sideY * dy;

  if (isRatio(ratio)) {
    if (!sideX) width = height * ratio;
    // The point of the diagonal that is nearest to the pointer.
    else if (sideY) width = ((width * ratio + height) * ratio) / (ratio * ratio + 1);
    const min = Math.max(x.min, y.min * ratio);
    const max = Math.min(x.max, y.max * ratio);
    width = Math.min(x.room, y.room * ratio, Math.max(min, Math.min(max, width)));
    height = width / ratio;
  } else {
    // A side that isn't dragged keeps its size, whatever the limits say.
    if (sideX) width = Math.min(x.room, Math.max(x.min, Math.min(x.max, width)));
    if (sideY) height = Math.min(y.room, Math.max(y.min, Math.min(y.max, height)));
  }
  width = Math.max(0, width);
  height = Math.max(0, height);

  // The sides are rounded and not the sizes, or the one that must stay would tremble.
  const startX = round(startOf(x, width, left, bounds.width));
  const startY = round(startOf(y, height, top, bounds.height));
  const endX = sideX < 0 ? old.x + old.width : startX + width;
  const endY = sideY < 0 ? old.y + old.height : startY + height;
  return { x: startX, y: startY, width: round(endX - startX), height: round(endY - startY) };
}

/** The largest box of a ratio (width divided by height) in the middle of the bounds. */
export function fitBox(ratio: number | undefined, { x = 0, y = 0, width, height }: Bounds): Box {
  // A picture that hasn't loaded gives 0 / 0.
  const w = isRatio(ratio) ? Math.min(width, height * ratio) : width;
  const h = isRatio(ratio) ? Math.min(height, width / ratio) : height;
  return {
    x: round(x + (width - w) / 2),
    y: round(y + (height - h) / 2),
    width: round(w),
    height: round(h),
  };
}

/** The size of the upright box around a picture that is turned by so many degrees. */
export function turnedSize(
  width: number,
  height: number,
  degrees: number,
): { width: number; height: number } {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.abs(Math.cos(angle));
  const sin = Math.abs(Math.sin(angle));
  return { width: round(width * cos + height * sin), height: round(width * sin + height * cos) };
}
