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

/** A softened picture of `GRID` pixels a side, in whole numbers, for telling drawings apart. */
export interface Print {
  /** The ink of each pixel and its neighbours, from 0 to 4,080: shapes half a pixel apart still count as alike. */
  ink: Uint16Array;
  /** The same of blocks of 4 × 4 pixels, and of all: two sums tell most drawings apart. */
  blocks: Uint32Array;
  sum: number;
}
const GRID = 24;
const BLOCK = 4;

export function printFrom(ink: Uint16Array): Print {
  const side = GRID / BLOCK;
  const blocks = new Uint32Array(side * side);
  let sum = 0;
  ink.forEach((one, at) => {
    const block = Math.floor(at / GRID / BLOCK) * side + Math.floor((at % GRID) / BLOCK);
    blocks[block] = (blocks[block] as number) + one;
    sum += one;
  });
  return { ink, blocks, sum };
}

export async function printOf(drawn: Art): Promise<Print> {
  const { ink } = await pictureOf(drawn, GRID);
  const soft = new Uint16Array(ink.length);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const inside = x + dx >= 0 && x + dx < GRID && y + dy >= 0 && y + dy < GRID;
          if (!inside) continue;
          const own = Math.round((ink[(y + dy) * GRID + x + dx] as number) * 255);
          sum += own * (dx && dy ? 1 : dx || dy ? 2 : 4);
        }
      }
      soft[y * GRID + x] = sum;
    }
  }
  return printFrom(soft);
}

function apart(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let sum = 0;
  for (let at = 0; at < a.length; at++) sum += Math.abs((a[at] as number) - (b[at] as number));
  return sum;
}
const total = (ink: ArrayLike<number>) => {
  let sum = 0;
  for (let at = 0; at < ink.length; at++) sum += ink[at] as number;
  return sum;
};
/** How different two pictures are: 0 is the same, 1 has nothing in common. */
export function difference(
  a: Pick<Picture, "ink"> | Print,
  b: Pick<Picture, "ink"> | Print,
): number {
  const sum = total(a.ink) + total(b.ink);
  return sum === 0 ? 0 : apart(a.ink, b.ink) / sum;
}

/**
 * The pictures that differ by less than `limit` from others, by id. Pictures can't be nearer to each
 * other than their sums are, so only those with about as much ink are compared, block by block, and
 * pixel by pixel only the few that are left.
 */
export function alike(prints: ReadonlyMap<string, Print>, limit: number): Map<string, string[]> {
  const sorted = [...prints].sort(([, a], [, b]) => a.sum - b.sum);
  const found = new Map<string, string[]>();
  const add = (id: string, other: string) => found.set(id, [...(found.get(id) ?? []), other]);
  sorted.forEach(([id, one], index) => {
    for (let next = index + 1; next < sorted.length; next++) {
      const [other, print] = sorted[next] as [string, Print];
      const most = limit * (one.sum + print.sum);
      if (print.sum - one.sum >= most && print.sum > 0) break;
      if (apart(one.blocks, print.blocks) >= most && print.sum > 0) continue;
      if (difference(one, print) >= limit) continue;
      add(id, other);
      add(other, id);
    }
  });
  for (const others of found.values()) others.sort();
  return found;
}

/** A patch of pixels that belong together. */
export interface Patch {
  /** In square units. */
  area: number;
  /** Its middle. */
  x: number;
  y: number;
  atEdge: boolean;
  /** Where in the picture its pixels are. */
  pixels: readonly number[];
}

/** The patches of pixels that `belongs` picks. */
export function patches({ size }: Picture, belongs: (at: number) => boolean): Patch[] {
  const seen = new Uint8Array(size * size);
  const unit = 24 / size;
  const found: Patch[] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || !belongs(start)) continue;
    const queue = [start];
    const pixels: number[] = [];
    seen[start] = 1;
    let [count, sumX, sumY, atEdge] = [0, 0, 0, false];
    while (queue.length > 0) {
      const at = queue.pop() as number;
      pixels.push(at);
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
    found.push({ area: count * unit * unit, x: middle(sumX), y: middle(sumY), atEdge, pixels });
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
