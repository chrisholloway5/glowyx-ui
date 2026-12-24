import { type Box, type BoxHandle, resizeBox, turnedSize } from "./box-geometry.js";

/*
 * The sums of a crop on a picture that is flipped and turned. A crop is a box in pixels of the picture
 * as it is seen then, counted from the top left corner of the upright box around it: what `exportImage`
 * takes. It never holds an empty corner, however the picture is turned.
 */

export interface PictureSize {
  width: number;
  height: number;
}

/** How a picture lies: mirrored first, then turned clockwise by so many degrees. */
export interface Pose {
  rotation: number;
  flip: { x: boolean; y: boolean };
}

export interface CropLimits {
  /** Width divided by height, or `null` for any. */
  ratio: number | null;
  /** In pixels of the picture. */
  minWidth: number;
  minHeight: number;
  /** How many times the largest crop is as wide as the smallest. */
  maxZoom: number;
}

const between = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** `+ 0` turns -0 into 0. */
const round = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

/** Exact at a quarter turn, where the browser's own numbers are a hair off. */
function turnOf(rotation: number): { cos: number; sin: number } {
  const angle = (rotation * Math.PI) / 180;
  return { cos: round(Math.cos(angle)), sin: round(Math.sin(angle)) };
}

/** From -180 to 180, without the first. What is no number, such as an empty field's, is no turn. */
export function normalTurn(degrees: number): number {
  if (!Number.isFinite(degrees)) return 0;
  const turn = ((degrees % 360) + 360) % 360;
  return round(turn > 180 ? turn - 360 : turn);
}

/** The largest crop of a ratio that fits into the turned picture. */
export function largestCrop(size: PictureSize, rotation: number, ratio: number): PictureSize {
  const { cos, sin } = turnOf(rotation);
  const [c, s] = [Math.abs(cos), Math.abs(sin)];
  const width = Math.min(size.width / (c + s / ratio), size.height / (s + c / ratio));
  return { width: round(width), height: round(width / ratio) };
}

/** The smallest crop that the limits allow, no larger than the largest. */
export function smallestCrop(
  size: PictureSize,
  rotation: number,
  { ratio, minWidth, minHeight, maxZoom }: CropLimits,
): PictureSize & { byPixels: boolean } {
  if (ratio === null) {
    const seen = turnedSize(size.width, size.height, rotation);
    const least = Math.min(seen.width, seen.height) / maxZoom;
    const width = Math.min(seen.width, Math.max(minWidth, least));
    const height = Math.min(seen.height, Math.max(minHeight, least));
    return { width, height, byPixels: minWidth > least || minHeight > least };
  }
  const most = largestCrop(size, rotation, ratio).width;
  const asked = Math.max(minWidth, minHeight * ratio);
  const width = Math.min(most, Math.max(asked, most / maxZoom));
  return { width: round(width), height: round(width / ratio), byPixels: asked > most / maxZoom };
}

/** How far the middle of a box may be from the picture's own middle, along the picture's own sides. */
function reach(size: PictureSize, rotation: number, width: number, height: number) {
  // The box as the picture sees it, which is turned the other way: the room it takes there.
  const taken = turnedSize(width, height, rotation);
  return { x: (size.width - taken.width) / 2, y: (size.height - taken.height) / 2 };
}

/** Whether a crop has no empty corner. A thousandth of a pixel is none. */
export function fits(crop: Box, size: PictureSize, rotation: number): boolean {
  const { cos, sin } = turnOf(rotation);
  const seen = turnedSize(size.width, size.height, rotation);
  const x = crop.x + crop.width / 2 - seen.width / 2;
  const y = crop.y + crop.height / 2 - seen.height / 2;
  const room = reach(size, rotation, crop.width, crop.height);
  return (
    Math.abs(x * cos + y * sin) <= room.x + 0.001 && Math.abs(y * cos - x * sin) <= room.y + 0.001
  );
}

/** A box of this size, with its middle as near to `x` and `y` as the turned picture lets it be. */
function placed(
  x: number,
  y: number,
  { width, height }: PictureSize,
  size: PictureSize,
  rotation: number,
): Box {
  const { cos, sin } = turnOf(rotation);
  const seen = turnedSize(size.width, size.height, rotation);
  const room = reach(size, rotation, width, height);
  const [dx, dy] = [x - seen.width / 2, y - seen.height / 2];
  // Into the picture's own directions, held there, and back.
  const along = between(dx * cos + dy * sin, Math.min(0, -room.x), Math.max(0, room.x));
  const down = between(dy * cos - dx * sin, Math.min(0, -room.y), Math.max(0, room.y));
  return {
    x: round(seen.width / 2 + along * cos - down * sin - width / 2),
    y: round(seen.height / 2 + along * sin + down * cos - height / 2),
    width: round(width),
    height: round(height),
  };
}

/** The nearest crop that the limits and the picture allow. Its middle stays where it can. */
export function fitCrop(crop: Box, size: PictureSize, rotation: number, limits: CropLimits): Box {
  let { width, height } = crop;
  // No box at all, such as one from fields that are still empty.
  if (!(width > 0 && height > 0 && Number.isFinite(crop.x + crop.y))) {
    return firstCrop(size, rotation, limits);
  }
  const min = smallestCrop(size, rotation, limits);
  if (limits.ratio !== null) {
    const most = largestCrop(size, rotation, limits.ratio).width;
    width = between(Math.min(width, height * limits.ratio), min.width, most);
    height = width / limits.ratio;
  } else {
    width = Math.max(width, min.width);
    height = Math.max(height, min.height);
    // Both sides give way alike.
    const shrink = Math.min(1, largestCrop(size, rotation, width / height).width / width);
    width *= shrink;
    height *= shrink;
  }
  const middle = [crop.x + crop.width / 2, crop.y + crop.height / 2] as const;
  return placed(middle[0], middle[1], { width, height }, size, rotation);
}

/** The largest crop in the middle: what one begins with. Without a ratio, the whole picture. */
export function firstCrop(size: PictureSize, rotation: number, limits: CropLimits): Box {
  const seen = turnedSize(size.width, size.height, rotation);
  const most = largestCrop(size, rotation, limits.ratio ?? seen.width / seen.height);
  return placed(seen.width / 2, seen.height / 2, most, size, rotation);
}

/** How many times larger the crop could be: 1 for the largest of its shape. */
export function zoomOf(crop: Box, size: PictureSize, rotation: number): number {
  return Math.max(1, largestCrop(size, rotation, crop.width / crop.height).width / crop.width);
}

/**
 * The crop at another zoom. The place at `at`, in parts of the crop from 0 to 1, stays where it is, by
 * default its middle.
 */
export function zoomCrop(
  crop: Box,
  zoom: number,
  size: PictureSize,
  rotation: number,
  limits: CropLimits,
  at: { x: number; y: number } = { x: 0.5, y: 0.5 },
): Box {
  const ratio = crop.width / crop.height;
  const most = largestCrop(size, rotation, ratio);
  const min = smallestCrop(size, rotation, limits);
  const least = Math.max(min.width, min.height * ratio);
  const width = between(most.width / Math.max(1, zoom), Math.min(least, most.width), most.width);
  const height = width / ratio;
  return fitCrop(
    {
      x: crop.x + at.x * (crop.width - width),
      y: crop.y + at.y * (crop.height - height),
      width,
      height,
    },
    size,
    rotation,
    limits,
  );
}

/**
 * The same part of the picture after it was flipped or turned, as large as it was in proportion: so a
 * picture that is turned there and back has the crop it had. A free crop lies down with its picture.
 */
export function carryCrop(
  crop: Box,
  from: Pose,
  to: Pose,
  size: PictureSize,
  limits: CropLimits,
): Box {
  const old = turnOf(from.rotation);
  const oldSeen = turnedSize(size.width, size.height, from.rotation);
  const x = crop.x + crop.width / 2 - oldSeen.width / 2;
  const y = crop.y + crop.height / 2 - oldSeen.height / 2;
  // Back to the picture as it lies in its file, and from there on to the new pose.
  let along = x * old.cos + y * old.sin;
  let down = y * old.cos - x * old.sin;
  if (from.flip.x !== to.flip.x) along = -along;
  if (from.flip.y !== to.flip.y) down = -down;
  const now = turnOf(to.rotation);
  const seen = turnedSize(size.width, size.height, to.rotation);

  const quarters = Math.round((to.rotation - from.rotation) / 90);
  const shape = crop.width / crop.height;
  const ratio = limits.ratio ?? (quarters % 2 ? 1 / shape : shape);
  const width = largestCrop(size, to.rotation, ratio).width / zoomOf(crop, size, from.rotation);
  const height = width / ratio;
  return fitCrop(
    {
      x: seen.width / 2 + along * now.cos - down * now.sin - width / 2,
      y: seen.height / 2 + along * now.sin + down * now.cos - height / 2,
      width,
      height,
    },
    size,
    to.rotation,
    limits,
  );
}

/** The crop in another ratio, round the same middle and as large in proportion. `null` leaves it. */
export function shapeCrop(crop: Box, size: PictureSize, rotation: number, limits: CropLimits): Box {
  if (limits.ratio === null) return fitCrop(crop, size, rotation, limits);
  const width = largestCrop(size, rotation, limits.ratio).width / zoomOf(crop, size, rotation);
  const height = width / limits.ratio;
  return fitCrop(
    {
      x: crop.x + (crop.width - width) / 2,
      y: crop.y + (crop.height - height) / 2,
      width,
      height,
    },
    size,
    rotation,
    limits,
  );
}

/** The last box on the way from one to the other that has no empty corner. The first has none. */
function lastFitting(from: Box, to: Box, size: PictureSize, rotation: number): Box {
  if (fits(to, size, rotation)) return to;
  const mix = (part: number): Box => ({
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part,
    width: from.width + (to.width - from.width) * part,
    height: from.height + (to.height - from.height) * part,
  });
  let low = 0;
  let high = 1;
  for (let step = 0; step < 20; step += 1) {
    const middle = (low + high) / 2;
    if (fits(mix(middle), size, rotation)) low = middle;
    else high = middle;
  }
  return mix(low);
}

/**
 * Drags a side or a corner of the crop. The opposite one stays. `dx` and `dy` are the whole way since
 * the drag began, from the crop as it was then.
 */
export function dragCrop(
  crop: Box,
  handle: BoxHandle,
  dx: number,
  dy: number,
  size: PictureSize,
  rotation: number,
  limits: CropLimits,
): Box {
  const min = smallestCrop(size, rotation, limits);
  const options = {
    bounds: turnedSize(size.width, size.height, rotation),
    ratio: limits.ratio ?? undefined,
    minWidth: min.width,
    minHeight: min.height,
  };
  if (limits.ratio !== null) {
    return lastFitting(crop, resizeBox(crop, handle, dx, dy, options), size, rotation);
  }
  // One side after the other, so that a corner that meets the edge of a turned picture slides along it.
  const wider = lastFitting(crop, resizeBox(crop, handle, dx, 0, options), size, rotation);
  return lastFitting(wider, resizeBox(wider, handle, 0, dy, options), size, rotation);
}

/** In whole pixels inside the picture, as a server wants them. */
export function wholeCrop(crop: Box, size: PictureSize, rotation: number): Box {
  const seen = turnedSize(size.width, size.height, rotation);
  const [most, tallest] = [
    Math.max(1, Math.floor(seen.width)),
    Math.max(1, Math.floor(seen.height)),
  ];
  const width = between(Math.round(crop.width), 1, most);
  const height = between(Math.round(crop.height), 1, tallest);
  return {
    x: between(Math.round(crop.x), 0, most - width),
    y: between(Math.round(crop.y), 0, tallest - height),
    width,
    height,
  };
}

export const sameBox = (one: Box, other: Box) =>
  one.x === other.x &&
  one.y === other.y &&
  one.width === other.width &&
  one.height === other.height;
