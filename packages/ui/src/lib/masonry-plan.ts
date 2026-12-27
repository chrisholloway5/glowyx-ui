/**
 * Packs cards of different heights into columns, and says where each goes in a grid.
 * Kept free of "use client" so that a server can call it.
 */

export interface MasonryPlanOptions {
  /** How many columns there are. */
  count: number;
  /** The room between two cards, in the unit of the heights. Default 0. */
  gap?: number | undefined;
  /**
   * How much shorter than the next column another one has to be before a card goes there. `Infinity`
   * deals the cards out in turn. Default 0.
   */
  tolerance?: number | undefined;
  /** The columns, from 0, of the cards that keep theirs. */
  kept?: readonly (number | undefined)[] | undefined;
}

export interface MasonryPlan {
  /** The column of each card, from 0. */
  columns: number[];
  /** How far down each card begins. */
  tops: number[];
  /** The heights of the rows of a grid without a gap between them. */
  rows: number[];
  /** Where each card goes in that grid, as its `grid-area`. */
  areas: string[];
}

/**
 * The next card goes to the shortest column. Of those that are about as short it is the one after the last
 * card, or the first: that is how browsers do it for `display: grid-lanes`, and it keeps cards of nearly
 * the same height in the order in which people read.
 */
export function masonryPlan(
  heights: readonly number[],
  { count, gap = 0, tolerance = 0, kept = [] }: MasonryPlanOptions,
): MasonryPlan {
  const ends = Array.from({ length: Math.max(1, count) }, () => 0);
  const columns: number[] = [];
  const tops: number[] = [];
  const bottoms: number[] = [];
  let next = 0;
  heights.forEach((height, at) => {
    const least = Math.min(...ends);
    const isShort = (end: number) => end - least <= tolerance;
    let column = kept[at] ?? -1;
    if (ends[column] === undefined) column = ends.findIndex((end, i) => i >= next && isShort(end));
    if (column < 0) column = ends.findIndex(isShort);
    const top = ends[column] ?? 0;
    // One that shows nothing takes no room, and no gap either.
    const bottom = height > 0 ? top + height + gap : top;
    ends[column] = bottom;
    columns.push(column);
    tops.push(top);
    bottoms.push(bottom);
    next = column + 1;
  });

  // A line wherever a card begins, and one below the longest column, where nothing is left between.
  const end = Math.max(0, ...ends.map((each) => each - gap));
  const lines = [...new Set([0, ...tops, end])].filter((line) => line <= end).sort((a, b) => a - b);
  const numbers = new Map(lines.map((line, i) => [line, i + 1]));
  return {
    columns,
    tops,
    rows: lines.slice(1).map((line, i) => line - (lines[i] ?? 0)),
    areas: columns.map((column, at) => {
      const from = numbers.get(tops[at] ?? 0) ?? lines.length;
      const to = numbers.get(bottoms[at] ?? 0) ?? lines.length;
      return `${from} / ${column + 1} / ${Math.max(from + 1, to)}`;
    }),
  };
}
