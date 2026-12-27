import type { DataColumn, DataTableState } from "./table-model.js";

/*
 * Where the columns of a data grid stand, worked out from their widths alone, so that nothing has to be
 * measured. In px at the usual size of text: the grid writes them in rem, and they grow with the text.
 */

/** From so many columns on, only those in view are drawn. */
export const MANY_COLUMNS = 30;
/** How wide a column is that says nothing of it. */
export const USUAL_WIDTH = 160;
/** How far beyond the view columns are drawn, so that a slow scroll shows no gap. */
const BEYOND = 200;

export interface GridColumns {
  /** Where each column begins, and at last where the last one ends. */
  starts: readonly number[];
  /** How many stay at each side while the others scroll. */
  pins: { start: number; end: number };
  /** The column that takes the room which is left, or -1. */
  wide: number;
}

/**
 * Places the columns one after the other behind `lead`, the width of the row numbers. The pinned ones have to
 * leave two fifths of `room` to the others: one that doesn't fit scrolls along. Without `room` all fit.
 */
export function placeColumns<Row>(
  columns: readonly DataColumn<Row>[],
  { widths, pinned }: Pick<DataTableState, "widths" | "pinned">,
  lead: number,
  room = Number.POSITIVE_INFINITY,
): GridColumns {
  const starts = [lead];
  let wide = -1;
  for (const [at, { id, width, minWidth = 0, maxWidth = Infinity }] of columns.entries()) {
    const own = widths[id] ?? width;
    const isPinned = pinned.start.includes(id) || pinned.end.includes(id);
    if (own === undefined && maxWidth === Infinity && !isPinned) wide = at;
    const end = (starts[at] ?? 0) + Math.min(maxWidth, Math.max(minWidth, own ?? USUAL_WIDTH));
    starts.push(end);
  }
  const widthOf = (at: number) => (starts[at + 1] ?? 0) - (starts[at] ?? 0);
  const pins = { start: 0, end: 0 };
  let taken = lead;
  const fits = (at: number, ids: readonly string[]) => {
    const id = columns[at]?.id;
    if (id === undefined || !ids.includes(id) || taken + widthOf(at) > room * 0.6) return false;
    taken += widthOf(at);
    return true;
  };
  while (fits(pins.start, pinned.start)) pins.start += 1;
  while (fits(columns.length - 1 - pins.end, pinned.end)) pins.end += 1;
  return { starts, pins, wide };
}

/** Which columns a row draws, and between them how many it leaves out, as a number below 0. */
export type ColumnPlan = readonly number[];

/**
 * The columns to draw for a view that is `width` wide and has scrolled by `scroll`: the pinned ones, those in
 * view, and `keep`, which has the focus.
 */
export function planColumns(
  { starts, pins }: GridColumns,
  scroll: number,
  width: number,
  keep: number,
): number[] {
  const count = starts.length - 1;
  const isMany = count > MANY_COLUMNS;
  const plan: number[] = [];
  let left = 0;
  for (let at = 0; at < count; at++) {
    const isDrawn =
      !isMany ||
      at < pins.start ||
      at >= count - pins.end ||
      at === keep ||
      ((starts[at + 1] ?? 0) > scroll - BEYOND && (starts[at] ?? 0) < scroll + width + BEYOND);
    if (!isDrawn) {
      left += 1;
      continue;
    }
    if (left > 0) plan.push(-left);
    left = 0;
    plan.push(at);
  }
  if (left > 0) plan.push(-left);
  return plan;
}

/** How far the view has to have scrolled so that nothing covers a column. As far as now when nothing does. */
export function scrollToColumn(
  { starts, pins }: GridColumns,
  at: number,
  scroll: number,
  width: number,
): number {
  const count = starts.length - 1;
  if (at < pins.start || at >= count - pins.end) return scroll;
  const before = starts[pins.start] ?? 0;
  const after = (starts[count] ?? 0) - (starts[count - pins.end] ?? 0);
  const [start, end] = [starts[at] ?? 0, starts[at + 1] ?? 0];
  // The start last: of a column that is wider than the view, people see where it begins.
  return Math.min(Math.max(scroll, end + after - width), start - before);
}
