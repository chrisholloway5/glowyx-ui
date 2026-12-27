import { type Box, turnedSize } from "./box-geometry.js";

/**
 * The 20 numbers of an SVG `<feColorMatrix>`: four rows, for red, green, blue and alpha, of what each
 * takes from the four and what is added.
 */
export type ColorMatrix = readonly number[];

/** Each from -100 to 100, and 0 for a picture as it is. */
export interface ImageAdjustments {
  brightness?: number | undefined;
  contrast?: number | undefined;
  /** -100 is black and white. */
  saturation?: number | undefined;
  /** Above 0 towards yellow, below towards blue. */
  warmth?: number | undefined;
  /** Above 0 the darks turn grey, as in an old print; below they turn black. */
  fade?: number | undefined;
}

export interface ExportImageOptions {
  /** The part to keep, in pixels of the picture as it is seen once it is flipped and turned. */
  crop?: Box | undefined;
  /** Clockwise, in degrees. */
  rotation?: number | undefined;
  /** Mirrors it from side to side (`x`) or from top to bottom (`y`), before it is turned. */
  flip?: { x?: boolean | undefined; y?: boolean | undefined } | undefined;
  /** From `adjustMatrix`, or your own. */
  colors?: ColorMatrix | undefined;
  /** In pixels. With one of `width` and `height`, the other follows. */
  width?: number | undefined;
  height?: number | undefined;
  /** Neither side is longer than this, in pixels. A picture is never made larger for it. */
  maxSide?: number | undefined;
  /** The file has no more pixels than this. Default `16_000_000`, about the most an iPhone draws. */
  maxPixels?: number | undefined;
  /** Default `"image/webp"`. */
  type?: string | undefined;
  /** From 0 to 1, for WebP and JPEG. Default `0.9`. */
  quality?: number | undefined;
  /** A CSS colour behind what is transparent. JPEG has no transparency: there it is white by default. */
  background?: string | undefined;
}

type Reason = "cross-origin" | "decode" | "too-large" | "empty";

const messages: Readonly<Record<Reason, string>> = {
  "cross-origin":
    "The picture is from another site, which doesn't allow this one to read it. That site has to send Access-Control-Allow-Origin, and an <img> needs crossOrigin.",
  decode: "The picture couldn't be loaded, or this browser can't read it.",
  "too-large": "The picture is too large for this browser.",
  empty: "There is nothing to export: the file or the crop is empty.",
};

/** Why a picture couldn't be exported, in `reason`. */
export class ImageExportError extends Error {
  readonly reason: Reason;

  constructor(reason: Reason, options?: { cause?: unknown }) {
    super(messages[reason], options);
    this.name = "ImageExportError";
    this.reason = reason;
  }
}

/** An iPhone draws nothing, and says nothing, above about 16.7 million pixels. */
const MOST_PIXELS = 16_000_000;
/** The longest side a WebP file can have. */
const LONGEST_SIDE = 16_383;
/** How many pixels are coloured in one go: a few milliseconds. */
const SLICE = 500_000;

const isError = (error: unknown, name: string) => (error as Error | undefined)?.name === name;

/** Waits until an `<img>` can be drawn. */
async function toBitmap(image: HTMLImageElement): Promise<ImageBitmap> {
  await image.decode();
  // Older browsers refuse the word, and turn an <img> the right way without it.
  return createImageBitmap(image, { imageOrientation: "from-image" }).catch(() =>
    createImageBitmap(image),
  );
}

function imageOf(src: string, crossOrigin: "anonymous" | null): HTMLImageElement {
  const image = new Image();
  image.crossOrigin = crossOrigin;
  image.src = src;
  return image;
}

/** Whether a picture that can't be read can at least be shown: then only its site's leave is missing. */
async function isForbidden(src: string): Promise<boolean> {
  try {
    const { origin, protocol } = new URL(src, document.baseURI);
    if (!protocol.startsWith("http") || origin === location.origin) return false;
    await imageOf(src, null).decode();
    return true;
  } catch {
    return false;
  }
}

async function bitmapOf(source: Blob | HTMLImageElement | string): Promise<ImageBitmap> {
  if (typeof source === "string") return toBitmap(imageOf(source, "anonymous"));
  if ("decode" in source) return toBitmap(source);
  try {
    return await createImageBitmap(source, { imageOrientation: "from-image" });
  } catch {
    // SVG, and what an older browser can only read this way.
    const url = URL.createObjectURL(source);
    try {
      return await toBitmap(imageOf(url, null));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * A picture ready to be drawn, turned the way the camera was held. A string is its address. Call
 * `close()` when you are done with it. Rejects with an `ImageExportError`.
 */
export async function loadBitmap(source: Blob | HTMLImageElement | string): Promise<ImageBitmap> {
  if (typeof source === "object" && "size" in source && source.size === 0) {
    throw new ImageExportError("empty");
  }
  try {
    return await bitmapOf(source);
  } catch (cause) {
    const forbidden =
      isError(cause, "SecurityError") ||
      (typeof source === "string" && (await isForbidden(source)));
    throw new ImageExportError(forbidden ? "cross-origin" : "decode", { cause });
  }
}

/**
 * The numbers for a set of adjustments. Put them into `<feColorMatrix values={matrix.join(" ")}>` in a
 * filter with `colorInterpolationFilters="sRGB"` to show what `exportImage` will write.
 */
export function adjustMatrix({
  brightness = 0,
  contrast = 0,
  saturation = 0,
  warmth = 0,
  fade = 0,
}: ImageAdjustments): ColorMatrix {
  const part = (value: number) => Math.max(-1, Math.min(1, value / 100 || 0));
  const light = 2 ** part(brightness);
  const spread = 2 ** part(contrast);
  const warm = 0.2 * part(warmth);
  const faded = part(fade);
  const color = 1 + part(saturation);

  // What each channel is multiplied by, and what all get added: contrast turns about the middle.
  const gain = [1 + warm, 1, 1 - warm].map((channel) => channel * light * spread);
  const added = (1 - spread) / 2;
  // Fading comes last, so that it greys the darks of the finished picture.
  const fadeGain = 1 - 0.3 * faded;
  const share = [0.2126, 0.7152, 0.0722];
  const round = (value: number) => Math.round(value * 1e6) / 1e6 + 0;

  const rows = [0, 1, 2].map((to) => [
    ...[0, 1, 2].map((from) => {
      const kept = (from === to ? color : 0) + (share[from] as number) * (1 - color);
      return round(kept * (gain[from] as number) * fadeGain);
    }),
    0,
    round(added * fadeGain + 0.2 * faded),
  ]);
  return [...rows.flat(), 0, 0, 0, 1, 0];
}

const plain = adjustMatrix({}).join();

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new ImageExportError("too-large");
  context.imageSmoothingQuality = "high";
  return { canvas, context };
}

/** Gives the memory back now: an iPhone soon runs out of what canvases may take together. */
function free(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/** Lets the page breathe. Not by a timer: in a tab in the background those wait for a second each. */
const pause = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

/** By hand, as Safari has no `filter` on a canvas. */
async function applyColors(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  matrix: ColorMatrix,
): Promise<void> {
  const rows = Math.max(1, Math.floor(SLICE / width));
  for (let top = 0; top < height; top += rows) {
    if (top > 0) await pause();
    const image = context.getImageData(0, top, width, Math.min(rows, height - top));
    const { data } = image;
    for (let at = 0; at < data.length; at += 4) {
      const [r, g, b, a] = [data[at], data[at + 1], data[at + 2], data[at + 3]] as [
        number,
        number,
        number,
        number,
      ];
      for (let to = 0; to < 4; to++) {
        const row = to * 5;
        // The array rounds, and holds the value between 0 and 255.
        data[at + to] =
          (matrix[row] as number) * r +
          (matrix[row + 1] as number) * g +
          (matrix[row + 2] as number) * b +
          (matrix[row + 3] as number) * a +
          (matrix[row + 4] as number) * 255;
      }
    }
    context.putImageData(image, 0, top);
  }
}

const between = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** The crop in whole pixels inside the picture: half a pixel outside would be a dark line. */
function wholeCrop(crop: Box | undefined, width: number, height: number): Box {
  if (!crop) return { x: 0, y: 0, width, height };
  if (!(crop.width > 0 && crop.height > 0)) throw new ImageExportError("empty");
  const w = between(Math.round(crop.width), 1, width);
  const h = between(Math.round(crop.height), 1, height);
  return {
    x: between(Math.round(crop.x) || 0, 0, width - w),
    y: between(Math.round(crop.y) || 0, 0, height - h),
    width: w,
    height: h,
  };
}

/** What an empty or half-written field gives, 0 or NaN, is no length. */
const lengthOf = (value: number | undefined) =>
  value && value > 0 && Number.isFinite(value) ? value : undefined;

/** How much smaller it has to be. */
const shrinkTo = (width: number, height: number, pixels: number) =>
  Math.min(1, Math.sqrt(pixels / (width * height)), LONGEST_SIDE / Math.max(width, height));

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new ImageExportError("too-large"))),
      type,
      quality,
    );
  });

function isJpeg(source: Blob | HTMLImageElement | string): boolean {
  if (typeof source === "object" && "type" in source) return source.type === "image/jpeg";
  const src = typeof source === "string" ? source : source.currentSrc || source.src;
  return /^data:image\/jpeg/i.test(src) || /\.jpe?g(?:[?#]|$)/i.test(src);
}

/** Flips, turns and cuts, then shrinks. What it returns is no larger than `width` by `height`. */
function draw(
  bitmap: ImageBitmap,
  crop: Box,
  rotation: number,
  flip: ExportImageOptions["flip"],
  width: number,
  height: number,
) {
  const turned = turnedSize(bitmap.width, bitmap.height, rotation);
  const angle = (rotation * Math.PI) / 180;
  // Exact at a quarter turn, or its edges would be blurred.
  const cos = Math.round(Math.cos(angle) * 1e12) / 1e12;
  const sin = Math.round(Math.sin(angle) * 1e12) / 1e12;

  const first = shrinkTo(crop.width, crop.height, Math.max(MOST_PIXELS, width * height));
  let w = Math.max(1, Math.round(crop.width * first));
  let h = Math.max(1, Math.round(crop.height * first));
  let { canvas, context } = canvasOf(w, h);
  context.scale(w / crop.width, h / crop.height);
  context.translate(turned.width / 2 - crop.x, turned.height / 2 - crop.y);
  context.transform(cos, sin, -sin, cos, 0, 0);
  context.scale(flip?.x ? -1 : 1, flip?.y ? -1 : 1);
  context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);

  // In halves: in one large step a browser skips pixels, and fine lines break up.
  while (w !== width || h !== height) {
    const nextW = w / 2 > width ? Math.ceil(w / 2) : width;
    const nextH = h / 2 > height ? Math.ceil(h / 2) : height;
    const next = canvasOf(nextW, nextH);
    next.context.drawImage(canvas, 0, 0, nextW, nextH);
    free(canvas);
    ({ canvas, context } = next);
    [w, h] = [nextW, nextH];
  }
  context.resetTransform();
  return { canvas, context };
}

/**
 * Flips, turns, cuts, shrinks and colours a picture, in this order, and gives back a file. A string is
 * its address. What the camera wrote into the file, such as the place, isn't carried over.
 *
 * A browser that can't write the `type` writes PNG, or JPEG when that is what it was given: the
 * result's own `type` says which. Rejects with an `ImageExportError`.
 */
export async function exportImage(
  source: Blob | HTMLImageElement | string,
  options: ExportImageOptions = {},
): Promise<Blob> {
  const { colors, type = "image/webp", quality = 0.9, background } = options;
  const rotation = Number.isFinite(options.rotation) ? (options.rotation as number) : 0;
  const maxPixels = Number(options.maxPixels) > 0 ? (options.maxPixels as number) : MOST_PIXELS;
  const bitmap = await loadBitmap(source);
  let canvas: HTMLCanvasElement | undefined;
  try {
    const turned = turnedSize(bitmap.width, bitmap.height, rotation);
    const crop = wholeCrop(
      options.crop,
      Math.max(1, Math.floor(turned.width)),
      Math.max(1, Math.floor(turned.height)),
    );
    const shape = crop.width / crop.height;
    const wantedHeight = lengthOf(options.height);
    let width = lengthOf(options.width) ?? (wantedHeight ? wantedHeight * shape : crop.width);
    let height = wantedHeight ?? width / shape;
    const longest = lengthOf(options.maxSide) ?? Number.POSITIVE_INFINITY;
    const smaller = Math.min(shrinkTo(width, height, maxPixels), longest / Math.max(width, height));
    // Down, or it would have too many pixels. The sum may end a hair under the number that was asked for.
    const whole = (length: number) =>
      smaller < 1 ? Math.floor(length + 1e-6) : Math.round(length);
    width = Math.max(1, whole(width * smaller));
    height = Math.max(1, whole(height * smaller));

    const drawn = draw(bitmap, crop, rotation, options.flip, width, height);
    canvas = drawn.canvas;
    if (colors && colors.join() !== plain) await applyColors(drawn.context, width, height, colors);

    const fill = (color: string) => {
      // Behind the picture, so that the adjustments leave this colour alone.
      drawn.context.globalCompositeOperation = "destination-over";
      // White first: a canvas ignores a colour it doesn't know, and would stay black.
      drawn.context.fillStyle = "#fff";
      drawn.context.fillStyle = color;
      drawn.context.fillRect(0, 0, width, height);
    };
    if (background || type === "image/jpeg") fill(background || "#fff");
    const file = await encode(canvas, type, quality);
    if (file.type === type || !isJpeg(source)) return file;
    // A photo as PNG would be ten times as large.
    fill("#fff");
    return await encode(canvas, "image/jpeg", quality);
  } catch (cause) {
    if (isError(cause, "SecurityError")) throw new ImageExportError("cross-origin", { cause });
    throw cause;
  } finally {
    bitmap.close();
    if (canvas) free(canvas);
  }
}
