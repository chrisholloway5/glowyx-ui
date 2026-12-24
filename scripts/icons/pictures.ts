/** Small grey pictures of icons, for the checks that look at pixels rather than at geometry. */
import sharp from "sharp";
import { type Art, markup } from "./styles.ts";

export interface Picture {
  size: number;
  /** How much ink each pixel holds, from 0 to 1, row by row. */
  ink: Float32Array;
}

/** Draws SVG elements of the 24 × 24 grid. */
export async function picture(inside: string, size: number): Promise<Picture> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${inside}</svg>`;
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ink = new Float32Array(size * size);
  for (let at = 0; at < ink.length; at++) ink[at] = (data[at * info.channels] as number) / 255;
  return { size, ink };
}
export const pictureOf = (drawn: Art, size: number) => picture(markup(drawn, "#000"), size);

/** The share of the picture that is inked. */
export const coverage = ({ ink }: Picture) => ink.reduce((sum, one) => sum + one, 0) / ink.length;

/** How different two pictures are: 0 is the same, 1 has nothing in common. */
export function difference(a: Picture, b: Picture): number {
  let apart = 0;
  let sum = 0;
  for (let at = 0; at < a.ink.length; at++) {
    const x = a.ink[at] as number;
    const y = b.ink[at] as number;
    apart += Math.abs(x - y);
    sum += x + y;
  }
  return sum === 0 ? 0 : apart / sum;
}

/** Softens a picture, so that shapes half a pixel apart still count as alike. */
export function blurred({ size, ink }: Picture): Picture {
  const soft = new Float32Array(ink.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const inside = x + dx >= 0 && x + dx < size && y + dy >= 0 && y + dy < size;
          if (inside)
            sum += (ink[(y + dy) * size + x + dx] as number) * (dx && dy ? 1 : dx || dy ? 2 : 4);
        }
      }
      soft[y * size + x] = sum / 16;
    }
  }
  return { size, ink: soft };
}

/** The size in square units and the middle of each patch of pixels that `belongs` picks. */
export function patches(
  { size }: Picture,
  belongs: (at: number) => boolean,
): { area: number; x: number; y: number; atEdge: boolean }[] {
  const seen = new Uint8Array(size * size);
  const unit = 24 / size;
  const found: { area: number; x: number; y: number; atEdge: boolean }[] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !belongs(start)) continue;
    const queue = [start];
    seen[start] = 1;
    let [count, sumX, sumY, atEdge] = [0, 0, 0, false];
    while (queue.length > 0) {
      const at = queue.pop() as number;
      const x = at % size;
      const y = (at - x) / size;
      count++;
      sumX += x;
      sumY += y;
      if (x === 0 || y === 0 || x === size - 1 || y === size - 1) atEdge = true;
      for (const next of [x > 0 ? at - 1 : -1, x < size - 1 ? at + 1 : -1, at - size, at + size]) {
        if (next < 0 || next >= seen.length || seen[next] || !belongs(next)) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    const middle = (sum: number) => Math.round((sum / count + 0.5) * unit * 4) / 4;
    found.push({ area: count * unit * unit, x: middle(sumX), y: middle(sumY), atEdge });
  }
  return found;
}

/** Ink that is thinner than `width` units: what a round tip of that width can't fill. */
export function slivers(drawn: Picture, width: number): Picture {
  const { size, ink } = drawn;
  const radius = ((width / 2) * size) / 24;
  const reach = Math.floor(radius);
  const disc: [number, number][] = [];
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      if (dx * dx + dy * dy <= radius * radius) disc.push([dx, dy]);
    }
  }
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < size && y < size && (ink[y * size + x] as number) > 0.5;
  const filled = new Uint8Array(ink.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!disc.every(([dx, dy]) => solid(x + dx, y + dy))) continue;
      for (const [dx, dy] of disc) filled[(y + dy) * size + x + dx] = 1;
    }
  }
  const left = new Float32Array(ink.length);
  for (let at = 0; at < ink.length; at++) {
    left[at] = (ink[at] as number) > 0.5 && !filled[at] ? 1 : 0;
  }
  return { size, ink: left };
}
