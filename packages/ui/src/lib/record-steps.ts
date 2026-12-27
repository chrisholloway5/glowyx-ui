/*
 * Which record comes before and after the one that is open beside its table, over the ends of the pages
 * too. Kept free of "use client": these are sums, and draw nothing.
 */
import { pageCountOf, type TableSnapshot } from "./table-model.js";

/** What the steps read of a table: the model of `useDataTable` has it. */
export interface StepTable<Row>
  extends Pick<TableSnapshot<Row>, "state" | "matchingRows" | "pageRows"> {
  mode: "client" | "server";
  rowCount: number | undefined;
  getRowId: (row: Row) => string;
}

/**
 * Where a step leads: to a row, and to the page that has it when that isn't the one that is shown. With
 * a server only the page is known until its rows are there.
 */
export type RecordStep<Row> = { row: Row; page: number | undefined } | { page: number };

/** The rows in the order they are drawn, those of all pages. Of a server's rows only the page is here. */
export function stepRows<Row>(table: StepTable<Row>): readonly Row[] {
  const { mode, state, matchingRows, pageRows, getRowId } = table;
  if (mode === "server") return pageRows;
  const { top, bottom } = state.pinnedRows;
  if (top.length + bottom.length === 0) return matchingRows;
  // Those that are pinned stand on every page, and count once.
  const held = (ids: readonly string[]) =>
    ids.flatMap((id) => matchingRows.filter((row) => getRowId(row) === id));
  const first = held(top);
  const last = held(bottom.filter((id) => !top.includes(id)));
  const pinned = new Set([...first, ...last]);
  return [...first, ...matchingRows.filter((row) => !pinned.has(row)), ...last];
}

/** The place in the whole list, from 1, of the row at `index` in `stepRows`. */
export function recordPosition(
  { mode, state: { page, pageSize } }: Pick<StepTable<unknown>, "mode" | "state">,
  index: number,
): number {
  const before = mode === "server" && pageSize !== "all" ? (page - 1) * pageSize : 0;
  return before + index + 1;
}

/** The page that shows the row at `index`, and nothing for one that is pinned and stands on all. */
function pageAt<Row>(table: StepTable<Row>, rows: readonly Row[], index: number) {
  const { page, pageSize, pinnedRows } = table.state;
  if (table.mode === "server" || pageSize === "all") return undefined;
  const id = table.getRowId(rows[index] as Row);
  const { top, bottom } = pinnedRows;
  if (top.includes(id) || bottom.includes(id)) return undefined;
  const ahead = rows.filter((row) => top.includes(table.getRowId(row))).length;
  const to = Math.floor((index - ahead) / pageSize) + 1;
  return to === page ? undefined : to;
}

/**
 * The step from the record at `index` in `stepRows` to the next one (`by` is 1) or the one before (-1).
 * A record that a filter has taken out of the list left a gap: with `isGap`, `index` is where it stood,
 * and the next one is the row that has taken its place. `undefined` at the ends of the list.
 */
export function recordStep<Row>(
  table: StepTable<Row>,
  rows: readonly Row[],
  { index, isGap }: { index: number; isGap: boolean },
  by: 1 | -1,
): RecordStep<Row> | undefined {
  const at = isGap && by === 1 ? index : index + by;
  const row = rows[at];
  if (at >= 0 && row !== undefined) return { row, page: pageAt(table, rows, at) };
  const { page, pageSize } = table.state;
  if (table.mode !== "server" || pageSize === "all") return undefined;
  if (by === -1) return page > 1 ? { page: page - 1 } : undefined;
  // Without a total a full page may have another one after it.
  const isMore =
    table.rowCount === undefined
      ? rows.length >= pageSize
      : page < pageCountOf(table.rowCount, pageSize);
  return isMore ? { page: page + 1 } : undefined;
}
