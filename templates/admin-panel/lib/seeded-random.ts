/**
 * Numbers that look random and are the same on the server and in the browser. A picture drawn with
 * Math.random() differs between the two: React warns, and the stars jump. Everything here is
 * whole-number maths, additions and multiplications, because Math.sin and its like may differ in the
 * last digit from one engine to the next. Write places into markup with two decimals at most
 * (`Number(x.toFixed(2))`), so that the attribute's text agrees too.
 */

/** Two whole numbers stirred into one, from 0 up to 2 ** 32. */
function stir(a: number, b: number): number {
  let n = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return (n ^ (n >>> 15)) >>> 0;
}

/**
 * The number that belongs to thing `i`, from 0 up to but not including 1. `salt` tells its size from
 * its colour, or one seed from another. Both are whole numbers.
 */
export function hash(i: number, salt: number): number {
  return stir(i, salt) / 4294967296;
}

/** A generator for loops: each call gives the next number, from 0 up to but not including 1. `seed` is a whole number. */
export function seeded(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

const frac = (value: number) => value - Math.floor(value);

/**
 * Point `i` of a sequence that fills a box evenly, as shares of its width and height. Any first few
 * cover the box, so more points can be added without moving those that are there. Each `salt`, a
 * whole number, gives another sequence.
 */
export function spread(i: number, salt = 0): [u: number, v: number] {
  // Salt 0 is the dust of Particles. Another one starts and strays otherwise, but not anywhere: from
  // these two strips the first 8 points never leave a quarter of the box empty.
  const strip = 2 * hash(salt, 11);
  const startU = salt ? 0.5 * Math.floor(strip) + 0.12 * frac(strip) : 0.5;
  const startV = salt ? hash(salt, 12) : 0.5;
  const stray = 2 * salt;
  return [
    frac(startU + (i + 1) * 0.7548776662 + 0.09 * hash(i, stray + 1)),
    frac(startV + (i + 1) * 0.569840291 + 0.09 * hash(i, stray + 2)),
  ];
}

/** A seed from a name, a whole number from 0 up to 2 ** 32. The same for "é" typed as one sign or as two. */
export function seedOf(text: string): number {
  const name = text.normalize("NFC");
  let n = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) n = Math.imul(n ^ name.charCodeAt(i), 0x01000193);
  return stir(n, name.length);
}

const lean = Math.SQRT1_2;
/** The eight ways a slope can face. */
const ways: readonly (readonly [number, number])[] = [
  [1, 0],
  [lean, lean],
  [0, 1],
  [-lean, lean],
  [-1, 0],
  [-lean, -lean],
  [0, -1],
  [lean, -lean],
];

/** How high the slope of corner (`column`, `row`) is at a place this far from it. */
function slope(column: number, row: number, seed: number, dx: number, dy: number): number {
  const [wayX, wayY] = ways[stir(stir(column, row), seed) >>> 29] as readonly [number, number];
  return wayX * dx + wayY * dy;
}

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Smooth noise from -1 to 1, for wind, hills and contour lines. It is 0 at whole numbers, and one
 * hill is about one unit wide: scale `x` and `y` to taste. `seed` is a whole number.
 */
export function noise2(x: number, y: number, seed: number): number {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const dx = x - column;
  const dy = y - row;
  const across = ease(dx);
  const top = slope(column, row, seed, dx, dy);
  const bottom = slope(column, row + 1, seed, dx, dy - 1);
  const upper = top + (slope(column + 1, row, seed, dx - 1, dy) - top) * across;
  const lower = bottom + (slope(column + 1, row + 1, seed, dx - 1, dy - 1) - bottom) * across;
  // Four slopes of length 1 come to at most half the root of 2, give or take the last digit.
  return Math.min(1, Math.max(-1, (upper + (lower - upper) * ease(dy)) * Math.SQRT2));
}
