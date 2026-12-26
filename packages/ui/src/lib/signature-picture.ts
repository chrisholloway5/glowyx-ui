/**
 * The pictures a Signature Pad gives away: an SVG that needs nothing from the page, neither its
 * colours nor its fonts. Everything here runs in events and effects, since it wants a canvas.
 * Kept free of "use client" so any module can import it.
 */

import { exportImage, loadBitmap } from "./image-export.js";
import { type InkBox, type InkStroke, inkBox, strokePath } from "./signature-ink.js";

/** A signature goes onto white paper, whatever the page looks like. */
const INK = "#18181b";
/** Around the ink, in the picture's pixels. */
const MARGIN = 4;
/** The longest side a photo is read at. More only makes the file larger. */
const PHOTO_SIDE = 1200;

/** Such an address can stand in an `src`, in CSS and in a form. As a picture its content can't run. */
export const svgAddress = (svg: string): string =>
  `data:image/svg+xml,${encodeURIComponent(svg).replace(/[!'()*]/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`)}`;

const escaped = (text: string) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

const inkOf = (color: string) => (color === "currentColor" ? INK : color);

const svgOf = ({ x, y, width, height }: InkBox, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}">${content}</svg>`;

/** The strokes, cut to the ink. */
export function drawnPicture(strokes: readonly InkStroke[], color: string): string | null {
  const ink = inkBox(strokes);
  if (!ink) return null;
  const [x, y] = [Math.floor(ink.x - MARGIN), Math.floor(ink.y - MARGIN)];
  const box = {
    x,
    y,
    width: Math.ceil(ink.x + ink.width + MARGIN) - x,
    height: Math.ceil(ink.y + ink.height + MARGIN) - y,
  };
  return svgOf(
    box,
    `<path fill="${escaped(inkOf(color))}" d="${strokes.map(strokePath).join("")}"/>`,
  );
}

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  // Read back pixel by pixel, which is slow from the graphics card.
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return context && { canvas, context };
}

/**
 * Cuts a canvas to what is on it, and puts it into an SVG at a `scale`-th of its size. `null` when it
 * is empty.
 */
function cutPicture(
  { canvas, context }: { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D },
  scale: number,
): string | null {
  const { width, height } = canvas;
  const { data } = context.getImageData(0, 0, width, height);
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // A trace of colour is dust on the paper, and not ink.
      if ((data[(y * width + x) * 4 + 3] as number) < 64) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  const margin = MARGIN * scale;
  const cut = canvasOf(right - left + 1 + 2 * margin, bottom - top + 1 + 2 * margin);
  if (!cut) return null;
  cut.context.drawImage(canvas, margin - left, margin - top);
  const box = { x: 0, y: 0, width: cut.canvas.width / scale, height: cut.canvas.height / scale };
  const address = cut.canvas.toDataURL("image/png");
  return svgOf(box, `<image width="${box.width}" height="${box.height}" href="${address}"/>`);
}

/**
 * A written name in a script font. It is painted, and not kept as text: on another computer, without
 * the font, the text would be another signature.
 */
export function writtenPicture(name: string, fontFamily: string, color: string): string {
  const size = 48;
  const scale = 3;
  const font = `${size * scale}px ${fontFamily}`;
  const probe = canvasOf(1, 1);
  if (probe) probe.context.font = font;
  const width = probe?.context.measureText(name).width ?? 0;
  // Room for the letters that reach far beyond their line, as script does.
  const paper = probe && canvasOf(width + 2 * size * scale, 3 * size * scale);
  if (paper) {
    paper.context.font = font;
    paper.context.fillStyle = inkOf(color);
    paper.context.fillText(name, size * scale, 1.8 * size * scale);
    const picture = cutPicture(paper, scale);
    if (picture) return picture;
  }
  // No canvas, or a font without these letters.
  const box = { x: 0, y: 0, width: Math.ceil(name.length * size * 0.6), height: size * 1.5 };
  return svgOf(
    box,
    `<text y="${size}" font-size="${size}" font-family="${escaped(fontFamily)}" fill="${escaped(inkOf(color))}">${escaped(name)}</text>`,
  );
}

/**
 * How bright the paper is around each place of a photo, which is never the same from corner to corner:
 * the brightest of each tile, softened between the middles of the tiles.
 */
function paperLight(light: Float32Array, width: number, height: number) {
  const tile = Math.max(8, Math.round(Math.max(width, height) / 12));
  const columns = Math.ceil(width / tile);
  const rows = Math.ceil(height / tile);
  const tiles = new Float32Array(columns * rows);
  for (let i = 0; i < light.length; i++) {
    const at = Math.floor(Math.floor(i / width) / tile) * columns + Math.floor((i % width) / tile);
    tiles[at] = Math.max(tiles[at] as number, light[i] as number);
  }
  const tileAt = (x: number, y: number) =>
    tiles[Math.min(rows - 1, Math.max(0, y)) * columns + Math.min(columns - 1, Math.max(0, x))] ??
    0;
  return (x: number, y: number) => {
    const [across, down] = [x / tile - 0.5, y / tile - 0.5];
    const [left, top] = [Math.floor(across), Math.floor(down)];
    const [dx, dy] = [across - left, down - top];
    return (
      (tileAt(left, top) * (1 - dx) + tileAt(left + 1, top) * dx) * (1 - dy) +
      (tileAt(left, top + 1) * (1 - dx) + tileAt(left + 1, top + 1) * dx) * dy
    );
  };
}

/**
 * A photo or scan of a signature without its paper: what is clearly darker than the paper around it
 * becomes ink. `null` when there is none. Rejects when the file is no picture that a browser reads.
 */
export async function photoPicture(file: Blob, color: string): Promise<string | null> {
  const bitmap = await loadBitmap(file);
  try {
    const smaller = Math.min(1, PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const paper = canvasOf(bitmap.width * smaller, bitmap.height * smaller);
    if (!paper) return null;
    const { canvas, context } = paper;
    const { width, height } = canvas;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const image = context.getImageData(0, 0, width, height);
    const { data } = image;

    const light = new Float32Array(width * height);
    for (let i = 0; i < light.length; i++) {
      const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]] as [number, number, number];
      light[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    const paperAt = paperLight(light, width, height);

    context.fillStyle = inkOf(color);
    context.fillRect(0, 0, 1, 1);
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data as unknown as [number, number, number];
    let inked = 0;
    for (let i = 0; i < light.length; i++) {
      const here = paperAt(i % width, Math.floor(i / width));
      const darker = here > 0 ? 1 - (light[i] as number) / here : 1;
      // Below a fifth it is the paper's grain or a shadow, and from a half on it is ink.
      const ink = Math.min(1, Math.max(0, (darker - 0.2) / 0.3));
      inked += ink;
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
      data[i * 4 + 3] = ink * 255;
    }
    // A signature leaves most of its paper free. This was a photo of something else.
    if (inked > light.length / 2) return null;
    context.putImageData(image, 0, 0);
    return cutPicture(paper, Math.max(1, Math.max(width, height) / 400));
  } finally {
    bitmap.close();
  }
}

/** How large a picture was made, in pixels. */
export function pictureSize(svg: string): { width: number; height: number } {
  const [, width, height] = / width="([\d.]+)" height="([\d.]+)"/.exec(svg) ?? [];
  return { width: Number(width) || 300, height: Number(height) || 100 };
}

/** One of our pictures as the address of a PNG, or `null` for an SVG from elsewhere. */
export function pngAddress(svg: string): string | null {
  const [, painted] = /href="(data:image\/png[^"]+)"/.exec(svg) ?? [];
  if (painted) return painted;
  const [, color, path] = /<path fill="([^"]+)" d="([^"]+)"/.exec(svg) ?? [];
  const [, box] = /viewBox="([^"]+)"/.exec(svg) ?? [];
  if (!color || !path || !box) return null;
  const [x, y, width, height] = box.split(" ").map(Number) as [number, number, number, number];
  // Sharp on paper too: a signature of 300 pixels becomes one of 900.
  const scale = 3;
  const paper = canvasOf(width * scale, height * scale);
  if (!paper) return null;
  paper.context.scale(scale, scale);
  paper.context.translate(-x, -y);
  paper.context.fillStyle = color;
  paper.context.fill(new Path2D(path));
  return paper.canvas.toDataURL("image/png");
}

/** One of our pictures as a file, at any size: an SVG is drawn anew and doesn't get blurred. */
export async function pictureToBlob(
  svg: string,
  type = "image/png",
  { width, background }: { width?: number | undefined; background?: string | undefined } = {},
): Promise<Blob> {
  const natural = pictureSize(svg).width;
  const factor = (width ?? natural * 3) / natural;
  const larger = svg.replace(
    / (width|height)="([\d.]+)"(?=[^>]*viewBox)/g,
    (_, side: string, value: string) => ` ${side}="${Number(value) * factor}"`,
  );
  const file = new Blob([larger], { type: "image/svg+xml" });
  return type === file.type ? file : exportImage(file, { type, background });
}
