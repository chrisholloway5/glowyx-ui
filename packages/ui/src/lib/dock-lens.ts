/** How far the lens reaches on each side of the pointer, in pixels. */
export const range = 120;

/**
 * How far a point `d` px from the pointer is pushed away from it. `extra` is what the icon at the
 * pointer gains: .4 at a magnification of 1.4.
 */
export function push(d: number, extra: number): number {
  const c = Math.max(-range, Math.min(range, d));
  return extra * (c / 2 + (range / (2 * Math.PI)) * Math.sin((Math.PI * c) / range));
}

/** A label, in viewport pixels: the middle of its item, from the left of what holds it, and half its own width. */
export interface DockLabel {
  at: number;
  half: number;
}

/**
 * How far to move one or two labels so that each stays 8 px inside a page or a box of this width, and the two
 * stay 4 px apart. The first one stays put if it can.
 */
export function fit(
  first: DockLabel,
  second: DockLabel | undefined,
  width: number,
): [first: number, second: number] {
  const hold = (at: number, { half }: DockLabel) =>
    Math.max(half + 8, Math.min(width - half - 8, at));
  let a = hold(first.at, first);
  if (!second) return [a - first.at, 0];
  let b = hold(second.at, second);
  const side = second.at < first.at ? -1 : 1;
  const apart = first.half + second.half + 4;
  if ((b - a) * side < apart) {
    b = a + side * apart;
    const over = b - hold(b, second);
    a -= over;
    b -= over;
  }
  return [a - first.at, b - second.at];
}
