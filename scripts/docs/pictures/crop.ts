/** Which part of the window a picture shows. All numbers are CSS pixels. */
import type { PictureNotes } from "../../../apps/docs/src/content/item.ts";
import type { Box } from "../../../packages/ui/e2e/pieces/app/probes/motion.ts";

/** Width to height, of the plate and so of every crop. */
export const SHAPE = 640 / 400;
/** The room round a piece. */
export const ROOM = 24;
/** Nothing is shown larger than this makes it: two and a half times its size. */
const CLOSEST = 256;
/** What would need more than this only because it is long is shown from its beginning instead, in less. */
const LONG = { most: 560, instead: 480 };

/** How wide a crop has to be to hold all of a box, with room round it. */
export const widthFor = ({ width, height }: Pick<Box, "width" | "height">) =>
  Math.max(CLOSEST, width + 2 * ROOM, (height + 2 * ROOM) * SHAPE);

/**
 * The crop that shows a piece as large as it can. When it is long, that is its beginning, its `end`, or the
 * `whole` of it. The crop may be larger than the window: the ground goes on round it.
 */
export function cropRound(box: Box, { end, whole }: Pick<PictureNotes, "end" | "whole"> = {}): Box {
  const all = widthFor(box);
  const wide = Math.max(CLOSEST, box.width + 2 * ROOM);
  const long = !whole && all > Math.max(wide, LONG.most);
  const width = long ? Math.max(wide, LONG.instead) : all;
  const height = width / SHAPE;
  const middle = box.y + (box.height - height) / 2;
  const edge = end ? box.y + box.height + ROOM - height : box.y - ROOM;
  return { x: box.x + (box.width - width) / 2, y: long ? edge : middle, width, height };
}

/** Whether two boxes are so far apart that a picture of both would show mostly what is between them. */
export function farApart(a: Box, b: Box): boolean {
  const gap = (one: number, size: number, other: number, otherSize: number) =>
    Math.max(other - (one + size), one - (other + otherSize));
  return Math.max(gap(a.x, a.width, b.x, b.width), gap(a.y, a.height, b.y, b.height)) > 80;
}

/**
 * The largest crop inside a box, for what fills the place it gets: a background. Its middle, or higher
 * up where the words on it begin above that. Above words that nothing is painted behind, the ground goes on.
 */
export function cropInside(box: Box, words = Number.POSITIVE_INFINITY): Box {
  const width = Math.min(box.width, box.height * SHAPE);
  const height = width / SHAPE;
  const top = words > box.y + 1 ? Math.max(box.y, words - ROOM) : words - ROOM;
  return {
    x: box.x + (box.width - width) / 2,
    y: Math.min(box.y + (box.height - height) / 2, top),
    width,
    height,
  };
}

/** Where Tailwind's layouts begin, as the pieces use them. */
const LAYOUTS = [640, 768, 1024];

/** How much wider a window may become on each side before another layout begins in it. */
export function roomBeside(width: number): number {
  const next = LAYOUTS.find((start) => start > width) ?? Number.POSITIVE_INFINITY;
  return Math.min(160, Math.floor((next - 1 - width) / 2));
}

/** Whether a piece in less room is still laid out as before. Much higher means that a row has broken in two. */
export const staysWhole = (before: Pick<Box, "height">, now: Pick<Box, "height">) =>
  now.height <= 1.4 * before.height;
