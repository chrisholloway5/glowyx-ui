/** Which part of the window a picture shows. All numbers are CSS pixels. */
import type { Box } from "../../../packages/ui/e2e/pieces/app/probes/picture.ts";

/** Width to height, of the plate and so of every crop. */
export const SHAPE = 640 / 400;
/** The room round a piece. */
export const ROOM = 24;
/** Nothing is shown larger than this makes it: two and a half times its size. */
const CLOSEST = 256;
/** What would need more than this only because it is long is shown from its beginning instead, in less. */
const LONG = { most: 560, instead: 480 };

const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high));

/** How wide a crop has to be to hold all of a box, with room round it. */
export const widthFor = ({ width, height }: Pick<Box, "width" | "height">) =>
  Math.max(CLOSEST, width + 2 * ROOM, (height + 2 * ROOM) * SHAPE);

/** The crop that shows a piece as large as it can. It never leaves the window. */
export function cropRound(box: Box, window: { width: number; height: number }): Box {
  const all = widthFor(box);
  const wide = Math.max(CLOSEST, box.width + 2 * ROOM);
  const most = Math.min(window.width, window.height * SHAPE);
  const long = all > Math.max(wide, LONG.most);
  const width = Math.min(long ? Math.max(wide, LONG.instead) : all, most);
  const height = width / SHAPE;
  // Something long begins where the picture begins, and goes on below it.
  const top = long ? box.y - ROOM : box.y + (box.height - height) / 2;
  return {
    x: between(0, box.x + (box.width - width) / 2, window.width - width),
    y: between(0, top, window.height - height),
    width,
    height,
  };
}

/** The largest crop inside a box, for what fills the place it gets: a background. */
export function cropInside(box: Box): Box {
  const width = Math.min(box.width, box.height * SHAPE);
  const height = width / SHAPE;
  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
}
