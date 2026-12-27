/**
 * Small capitals and digits for the drawings that need a word, such as a kind of file. A sign is
 * 3 units wide and 6 high between the middles of its lines: 3 × 5 pixels at 16 px, with one pixel
 * between two signs. That is the least that can still be read.
 */
import { type Corner, polyline, type Subpath } from "./geometry.ts";

interface Stroke {
  points: Corner[];
  close?: boolean;
}
interface Sign {
  width: number;
  strokes: Stroke[];
}

/** One line through points; a third number rounds the corner, and the pen rounds the others. */
const open = (...points: Corner[]): Stroke => ({ points });
const closed = (...points: Corner[]): Stroke => ({ points, close: true });
const sign = (width: number, ...strokes: Stroke[]): Sign => ({ width, strokes });

const signs: Record<string, Sign> = {
  A: sign(3, open([0, 6], [0, 0, 1.5], [3, 0, 1.5], [3, 6]), open([0, 3], [3, 3])),
  B: sign(
    3,
    closed([0, 0], [3, 0, 1.25], [3, 3, 1.25], [0, 3]),
    closed([0, 3], [3, 3, 1.25], [3, 6, 1.25], [0, 6]),
  ),
  C: sign(3, open([3, 0], [0, 0, 1.5], [0, 6, 1.5], [3, 6])),
  D: sign(3, closed([0, 0], [3, 0, 1.5], [3, 6, 1.5], [0, 6])),
  E: sign(3, open([3, 0], [0, 0], [0, 6], [3, 6]), open([0, 3], [2.25, 3])),
  F: sign(3, open([3, 0], [0, 0], [0, 6]), open([0, 3], [2.25, 3])),
  G: sign(3, open([3, 0], [0, 0, 1.5], [0, 6, 1.5], [3, 6, 1.5], [3, 3], [2, 3])),
  H: sign(3, open([0, 0], [0, 6]), open([3, 0], [3, 6]), open([0, 3], [3, 3])),
  I: sign(0, open([0, 0], [0, 6])),
  J: sign(3, open([3, 0], [3, 6, 1.5], [0, 6, 1.5], [0, 4.5])),
  K: sign(3, open([0, 0], [0, 6]), open([3, 0], [0.25, 3], [3, 6])),
  L: sign(3, open([0, 0], [0, 6], [3, 6])),
  M: sign(4.5, open([0, 6], [0, 0], [2.25, 3.5], [4.5, 0], [4.5, 6])),
  N: sign(3, open([0, 6], [0, 0], [3, 6], [3, 0])),
  O: sign(3, closed([0, 0, 1.5], [3, 0, 1.5], [3, 6, 1.5], [0, 6, 1.5])),
  P: sign(3, open([0, 6], [0, 0], [3, 0, 1.5], [3, 3, 1.5], [0, 3])),
  Q: sign(
    3,
    closed([0, 0, 1.5], [3, 0, 1.5], [3, 6, 1.5], [0, 6, 1.5]),
    open([2, 4.75], [3.25, 6.25]),
  ),
  R: sign(3, open([0, 6], [0, 0], [3, 0, 1.5], [3, 3, 1.5], [0, 3]), open([1.75, 3], [3, 6])),
  S: sign(3, open([3, 0], [0, 0, 1.25], [0, 3, 1.25], [3, 3, 1.25], [3, 6, 1.25], [0, 6])),
  T: sign(3, open([0, 0], [3, 0]), open([1.5, 0], [1.5, 6])),
  U: sign(3, open([0, 0], [0, 6, 1.5], [3, 6, 1.5], [3, 0])),
  V: sign(3, open([0, 0], [1.5, 6], [3, 0])),
  W: sign(4.5, open([0, 0], [0.75, 6], [2.25, 2.5], [3.75, 6], [4.5, 0])),
  X: sign(3, open([0, 0], [3, 6]), open([3, 0], [0, 6])),
  Y: sign(3, open([0, 0], [1.5, 3], [3, 0]), open([1.5, 3], [1.5, 6])),
  Z: sign(3, open([0, 0], [3, 0], [0, 6], [3, 6])),
  "0": sign(3, closed([0, 0, 1.5], [3, 0, 1.5], [3, 6, 1.5], [0, 6, 1.5])),
  "1": sign(1.5, open([0, 1.25], [1.5, 0], [1.5, 6])),
  "2": sign(3, open([0, 1.25], [0, 0, 1.25], [3, 0, 1.25], [3, 2.75, 0.75], [0, 6], [3, 6])),
  "3": sign(3, open([0, 0], [3, 0, 1.25], [3, 6, 1.25], [0, 6]), open([1, 3], [3, 3])),
  "4": sign(3, open([0, 0], [0, 3], [3, 3]), open([3, 0], [3, 6])),
  "5": sign(3, open([3, 0], [0, 0], [0, 3], [3, 3, 1.25], [3, 6, 1.25], [0, 6])),
  "6": sign(3, open([3, 0], [0, 0, 1.5], [0, 6, 1.25], [3, 6, 1.25], [3, 3, 1.25], [0, 3])),
  "7": sign(3, open([0, 0], [3, 0], [1, 6])),
  "8": sign(
    3,
    closed([0, 0, 1.25], [3, 0, 1.25], [3, 3, 1.25], [0, 3, 1.25]),
    closed([0, 3, 1.25], [3, 3, 1.25], [3, 6, 1.25], [0, 6, 1.25]),
  ),
  "9": sign(3, open([0, 6], [3, 6, 1.5], [3, 0, 1.25], [0, 0, 1.25], [0, 3, 1.25], [3, 3])),
  "+": sign(3, open([0, 3], [3, 3]), open([1.5, 1.5], [1.5, 4.5])),
  "-": sign(1.5, open([0, 3], [1.5, 3])),
  ".": sign(0, open([0, 5.75], [0, 6])),
  ":": sign(0, open([0, 1.5], [0, 1.75]), open([0, 4.25], [0, 4.5])),
  "/": sign(1.5, open([1.5, 0], [0, 6])),
};

/** The signs a word may have. */
export const letterSigns = Object.keys(signs).join("");
/** How high a word may be: 6 for two or three signs, 7.5 for one or two in a ring or a frame. */
export const letterHeights = [6, 7.5];

/** The signs whose middle line stands low in the larger size, for a round bowl above it. */
const low = "AGPRY49";

/** A sign half as wide again and a pixel higher, its middle line on a pixel too. */
function enlarge(char: string, { width, strokes }: Sign): Sign {
  const middle = low.includes(char) ? 4.5 : 3;
  const level = (y: number) =>
    y <= 3 ? (y * middle) / 3 : middle + ((y - 3) * (7.5 - middle)) / 3;
  const corner = ([x, y, r]: Corner): Corner => [x * 1.5, level(y), r && (r < 1.5 ? 1.5 : 2.25)];
  return sign(
    width * 1.5,
    ...strokes.map((stroke) => ({ ...stroke, points: stroke.points.map(corner) })),
  );
}

const large: Record<string, Sign> = {
  ...Object.fromEntries(Object.entries(signs).map(([char, one]) => [char, enlarge(char, one)])),
  // Alone, an upright line is no letter yet.
  I: sign(3, open([0, 0], [3, 0]), open([1.5, 0], [1.5, 7.5]), open([0, 7.5], [3, 7.5])),
  M: sign(7.5, open([0, 7.5], [0, 0], [3.75, 4.75], [7.5, 0], [7.5, 7.5])),
  W: sign(7.5, open([0, 0], [1.75, 7.5], [3.75, 2.5], [5.75, 7.5], [7.5, 0])),
  // Round, as the letters are, so that they aren't taken for a zero.
  O: sign(7.5, closed([0, 0, 3.75], [7.5, 0, 3.75], [7.5, 7.5, 3.75], [0, 7.5, 3.75])),
  Q: sign(
    7.5,
    closed([0, 0, 3.75], [7.5, 0, 3.75], [7.5, 7.5, 3.75], [0, 7.5, 3.75]),
    open([4.75, 4.75], [7.5, 7.5]),
  ),
  "1": sign(1.5, open([0, 1.5], [1.5, 0], [1.5, 7.5])),
  "2": sign(
    4.5,
    open([0, 1.75], [0, 0, 1.75], [4.5, 0, 1.75], [4.5, 3.25, 1], [0, 7.5], [4.5, 7.5]),
  ),
  "3": sign(
    4.5,
    open([0, 0], [4.5, 0, 1.5], [4.5, 3, 1.5], [1.5, 3]),
    open([1.5, 3], [4.5, 3, 2.25], [4.5, 7.5, 2.25], [0, 7.5]),
  ),
  "+": sign(4.5, open([0, 4.5], [4.5, 4.5]), open([2.25, 2.25], [2.25, 6.75])),
  "-": sign(3, open([0, 4.5], [3, 4.5])),
};
const BETWEEN = 3;
/** A sixteenth of the grid: a pixel of the smallest size. The middle of the first one is at 0.75. */
const PIXEL = 1.5;

/**
 * The lines of a word: its middle as near to `x` as whole pixels allow, the middle of its topmost
 * line at `y`. A sign that isn't there leaves a hole, and the caller says so.
 */
export function letters(word: string, x: number, y: number, height = 6): Subpath[] {
  const table = height === 6 ? signs : large;
  const drawn = [...word.toUpperCase()].flatMap((char) => table[char] ?? []);
  const width = drawn.reduce((sum, one) => sum + one.width + BETWEEN, -BETWEEN);
  let left = x - width / 2;
  // One large sign stands in the very middle, where its uprights are on the pixels by themselves.
  if (height === 6 || drawn.length > 1) {
    left = Math.round((left - PIXEL / 2) / PIXEL) * PIXEL + PIXEL / 2;
  }
  return drawn.flatMap((one) => {
    const from = left;
    left += one.width + BETWEEN;
    return one.strokes.map(({ points, close = false }) =>
      polyline(
        points.map(([px, py, r]): Corner => [px + from, py + y, r]),
        0,
        close,
      ),
    );
  });
}
