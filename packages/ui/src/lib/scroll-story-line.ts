/**
 * How far down the view a step of Scroll Story has to come to be read, in px. `share` of the view, and on
 * the last bit of the page down to the lower edge, or steps at the very end would never be reached.
 *
 * `offset` is how far the page is scrolled, and `range` how far it can be.
 */
export function readingLine(share: number, view: number, offset: number, range: number): number {
  const line = view * share;
  const below = view - line;
  // A short way is shared out over all of it, so that the first step isn't passed before anybody scrolls.
  const near = 1 - (range - offset) / Math.min(below, range);
  return range > 0 && below > 0 ? line + below * Math.min(1, Math.max(0, near)) : line;
}
