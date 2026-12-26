import { niceTicks } from "./chart-utils.js";

/** One series in one column. Places are in percent of the plot. */
export interface MarimekkoPart {
  /** Its place among the series, and that of its column among the rows of the data. */
  series: number;
  column: number;
  value: number;
  /** Its share of the column, and of everything, from 0 to 1. */
  share: number;
  total: number;
  /** Where it begins, from the base of its column, and how far it reaches. */
  from: number;
  tall: number;
}

export interface MarimekkoColumn {
  /** Its share of the whole width, from 0 to 1. */
  share: number;
  /** Where it begins and how wide it is. */
  at: number;
  wide: number;
  /** Its parts from the base up, without those that nothing can be drawn of. */
  parts: MarimekkoPart[];
}

export interface MarimekkoLayout {
  columns: MarimekkoColumn[];
  /** The numbers of the scale, from 0 to the full height. */
  ticks: number[];
}

const positive = (value: number | null | undefined) => (value && value > 0 ? value : 0);

/**
 * Columns as wide as their share of everything, and in them the parts. `values` has a list for each series, with a number
 * for each column. Without `sizes` a column is as wide as its parts add up to; of real heights all are equally wide then,
 * or the same number would count twice. Zero and less has no area, and takes none from the others.
 */
export function marimekkoLayout(
  values: readonly (readonly (number | null)[])[],
  count: number,
  sizes: readonly (number | null)[] | undefined,
  heights: "share" | "value",
): MarimekkoLayout {
  const rows = Array.from({ length: count }, (_, column) => column);
  const sums = rows.map((column) => values.reduce((sum, list) => sum + positive(list[column]), 0));
  const wides = sizes
    ? rows.map((column) => positive(sizes[column]))
    : heights === "value"
      ? rows.map(() => 1)
      : sums;
  const all = wides.reduce((sum, wide) => sum + wide, 0);
  const ticks = heights === "value" ? niceTicks(0, Math.max(0, ...sums)) : [0, 0.25, 0.5, 0.75, 1];
  const top = ticks[ticks.length - 1] as number;

  let at = 0;
  const columns = rows.map((column) => {
    const share = all > 0 ? (wides[column] as number) / all : 0;
    const sum = sums[column] as number;
    let from = 0;
    const parts = values.flatMap((list, series) => {
      const value = positive(list[column]);
      if (value === 0 || share === 0) return [];
      const tall = (value / (heights === "value" ? top : sum)) * 100;
      const part = {
        series,
        column,
        value,
        share: value / sum,
        total: (value / sum) * share,
        from,
        tall,
      };
      from += tall;
      return [part];
    });
    const placed = { share, at, wide: share * 100, parts };
    at += share * 100;
    return placed;
  });
  return { columns, ticks };
}

/** Where a name stands along the columns, in pixels, and on which line: 0 at its column, 1 the one further out. */
export interface MarimekkoName {
  line: 0 | 1;
  left: number;
  width: number;
}

/** Of names on one line, the pixels between two. */
const APART = 8;

/** A name for the line further out: how far to either side it may go and still touch its hairline. */
interface FarName {
  index: number;
  width: number;
  lowest: number;
  highest: number;
  wished: number;
}

/** Each as far to the left as it can stand, or null when they don't all fit. They come in their order. */
function leftmost(names: readonly FarName[]): number[] | null {
  let end = -APART;
  const lefts: number[] = [];
  for (const { width, lowest, highest } of names) {
    const left = Math.max(end + APART, lowest);
    if (left > highest) return null;
    lefts.push(left);
    end = left + width;
  }
  return lefts;
}

/**
 * Places the names of columns that stand side by side in `room` pixels. A name wider than its column goes to a line
 * further out, over the middle of its column, as many of them as fit there; larger columns choose first. One that finds no
 * place is cut short in its column where that leaves something to read, and else is null.
 */
export function placeNames(
  columns: readonly Pick<MarimekkoColumn, "at" | "wide">[],
  /** What each name takes in its column, and on the line further out. */
  widths: readonly (readonly [own: number, far: number])[],
  room: number,
): (MarimekkoName | null)[] {
  const names: (MarimekkoName | null)[] = columns.map(() => null);
  let far: FarName[] = [];
  const order = columns
    .map((_, i) => i)
    .sort((a, b) => (columns[b]?.wide ?? 0) - (columns[a]?.wide ?? 0) || a - b);
  for (const index of order) {
    const { at, wide } = columns[index] as MarimekkoColumn;
    const [own, taken] = widths[index] as readonly [number, number];
    const left = (at / 100) * room;
    const width = (wide / 100) * room;
    if (own <= width) {
      names[index] = { line: 0, left, width };
      continue;
    }
    const middle = left + width / 2;
    const one = {
      index,
      width: taken,
      lowest: Math.max(0, middle - taken),
      highest: Math.min(middle, room - taken),
      wished: middle - taken / 2,
    };
    const all = [...far, one].sort((a, b) => a.index - b.index);
    if (leftmost(all)) far = all;
    else if (width >= 48) names[index] = { line: 0, left, width };
  }
  // From the right each moves from there towards its middle, as far as the next one lets it.
  const lefts = leftmost(far) ?? [];
  let end = Number.POSITIVE_INFINITY;
  for (let i = far.length - 1; i >= 0; i--) {
    const { index, width, highest, wished } = far[i] as FarName;
    const left = Math.max(lefts[i] as number, Math.min(wished, highest, end - APART - width));
    names[index] = { line: 1, left, width };
    end = left;
  }
  return names;
}

/** Which names have a line to themselves where the columns lie as rows, `room` pixels high in all. Larger ones choose first. */
export function spacedNames(
  columns: readonly Pick<MarimekkoColumn, "at" | "wide">[],
  line: number,
  room: number,
): boolean[] {
  const middles = columns.map(({ at, wide }) => ((at + wide / 2) / 100) * room);
  const shown = columns.map(() => false);
  columns
    .map((_, i) => i)
    .sort((a, b) => (columns[b]?.wide ?? 0) - (columns[a]?.wide ?? 0) || a - b)
    .forEach((i) => {
      shown[i] = middles.every(
        (middle, j) => !shown[j] || Math.abs(middle - (middles[i] as number)) >= line,
      );
    });
  return shown;
}
