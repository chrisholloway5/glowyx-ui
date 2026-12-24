import { spreadLabels } from "./chart-layout.js";
import { measureScale } from "./measure-scale.js";

// Where the texts of a Linear Gauge stand. All lengths are in rem and worked out from the number of characters, so that
// a server draws the finished gauge.

/** The least space between two texts. */
const GAP = 0.5;

/** The order in which numbers get their place: both ends, then every eighth, fourth and second, then the rest. */
function byImportance(count: number): number[] {
  const all = Array.from({ length: count }, (_, i) => i);
  const rank = (i: number) =>
    i === 0 || i === count - 1 ? 0 : i % 8 === 0 ? 1 : i % 4 === 0 ? 2 : i % 2 === 0 ? 3 : 4;
  return all.sort((a, b) => rank(a) - rank(b) || a - b);
}

/**
 * From which of `extents` on, the lengths a scale may have from short to long, each number of it has room: its place in
 * that list, or null for never. `at` has the places from 0 to 1, `sizes` how long each text is. A number that fits a
 * short scale stays on a longer one.
 */
export function fitNumbers(
  at: readonly number[],
  sizes: readonly number[],
  extents: readonly number[],
): (number | null)[] {
  const levels: (number | null)[] = at.map(() => null);
  extents.forEach((extent, level) => {
    /** A text stays inside the ends of the scale. */
    const middle = (i: number) => {
      const half = Math.min(extent, sizes[i] ?? 0) / 2;
      return Math.min(extent - half, Math.max(half, (at[i] ?? 0) * extent));
    };
    for (const i of byImportance(at.length)) {
      if (levels[i] !== null) continue;
      const fits = levels.every(
        (other, j) =>
          other === null ||
          Math.abs(middle(i) - middle(j)) >= ((sizes[i] ?? 0) + (sizes[j] ?? 0)) / 2 + GAP,
      );
      if (fits) levels[i] = level;
    }
  });
  return levels;
}

/**
 * How far to move the label of each pointer from it, so that none covers another and none leaves the scale. `size` is
 * that of the longest. Worked out for the shortest scale there is, `extent`, the moves are right for every longer one
 * too: there the pointers only stand further apart.
 */
export function moveLabels(at: readonly number[], size: number, extent: number): number[] {
  const middles = spreadLabels(
    at.map((place) => place * extent - size / 2),
    size,
    Math.max(0, extent - size),
  );
  return middles.map(
    (middle, i) => Math.round((middle + size / 2 - (at[i] as number) * extent) * 100) / 100 + 0,
  );
}

interface Mark {
  value: number;
  at: number;
}

/**
 * The same scale in another unit, each value times `factor` plus `offset`: what it makes of a value, its two ends, and
 * its marks. They are round numbers of its own, but for those that somebody chose. Without `convert` it has none.
 */
export function secondScale(
  {
    min,
    max,
    ticks,
    marks,
  }: { min: number; max: number; ticks: number | readonly number[]; marks: readonly Mark[] },
  convert: { factor: number; offset: number } | undefined,
): { of: (value: number) => number; ends: [number, number]; marks: Mark[] } {
  const { factor, offset } = convert ?? { factor: 1, offset: 0 };
  const of = (value: number) => value * factor + offset;
  const ends: [number, number] = [of(min), of(max)];
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  if (!convert) return { of, ends, marks: [] };
  return {
    of,
    ends,
    marks:
      typeof ticks === "number"
        ? measureScale({ min: low, max: high, ticks }).ticks.map(({ value, at }) => ({
            value,
            at: factor < 0 ? 1 - at : at,
          }))
        : marks.map(({ value, at }) => ({ value: of(value), at })),
  };
}
