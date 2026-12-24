import { shares } from "./chart-utils.js";

// How the parts of a whole share out the cells of a Waffle Chart, and where a cell stands.

/** What is left of `total`: below zero when the values are more. A sum like 0.1 + 0.2 may miss its total by a hair. */
function leftOf(values: readonly number[], total: number): number {
  const left = total - values.reduce((all, value) => all + value, 0);
  return Math.abs(left) <= total * 1e-9 ? 0 : left;
}

/**
 * How many of `count` cells each value gets, by the largest remainder, and what is left for the rest of `total`. They
 * always add up to `count`. What is more than nothing gets at least one cell, the rest too, so that a goal which isn't
 * quite reached never looks full; the largest gives it away. Values are above zero.
 */
export function shareCells(
  values: readonly number[],
  count: number,
  total?: number | undefined,
): { cells: number[]; rest: number } {
  const sum = values.reduce((all, value) => all + value, 0);
  const left = total === undefined ? 0 : Math.max(0, leftOf(values, total));
  const whole = sum + left;
  if (!(whole > 0)) return { cells: values.map(() => 0), rest: count };

  const exact = [...values, left].map((value) => (value / whole) * count);
  // A hair more, so that 0.29 * 100 isn't 28.
  const cells = exact.map((value) => Math.floor(value + 1e-9));
  const order = exact
    .map((value, i) => ({ i, remainder: Math.round((value - (cells[i] as number)) * 1e9) }))
    .sort((a, b) => b.remainder - a.remainder || a.i - b.i);
  let open = count - cells.reduce((all, value) => all + value, 0);
  for (const { i } of order) {
    if (open <= 0) break;
    cells[i] = (cells[i] as number) + 1;
    open -= 1;
  }

  exact.forEach((value, i) => {
    if (value <= 0 || cells[i] !== 0) return;
    const most = cells.indexOf(Math.max(...cells));
    if ((cells[most] as number) < 2) return;
    cells[most] = (cells[most] as number) - 1;
    cells[i] = 1;
  });
  return { cells: cells.slice(0, -1), rest: cells.at(-1) as number };
}

/**
 * Each value's percentage: of the sum, or of `total` where there is one, and then more than 100 together when they are
 * more than it. Short of `total` they are never 100 together: the largest gives one away, as it does with its cells.
 */
export function sharePercents(values: readonly number[], total?: number | undefined): number[] {
  if (total === undefined || !(total > 0)) return shares(values);
  const left = leftOf(values, total);
  if (left < 0) return values.map((value) => Math.round((value / total) * 100));
  const percents = shares([...values, left]);
  if (left > 0 && percents.at(-1) === 0) {
    const most = percents.indexOf(Math.max(...percents));
    percents[most] = (percents[most] as number) - 1;
  }
  return percents.slice(0, -1);
}

export type WaffleDirection = "rows" | "columns";

/** The column and the row of a cell, from the lower left corner: row by row upwards, or column by column to the right. */
export function cellPlace(
  cell: number,
  columns: number,
  rows: number,
  direction: WaffleDirection,
): { column: number; row: number } {
  return direction === "rows"
    ? { column: cell % columns, row: Math.floor(cell / columns) }
    : { column: Math.floor(cell / rows), row: cell % rows };
}

/** The other way round: which cell stands there. */
export const cellAt = (
  column: number,
  row: number,
  columns: number,
  rows: number,
  direction: WaffleDirection,
): number => (direction === "rows" ? row * columns + column : column * rows + row);
