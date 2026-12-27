/*
 * Where the header cells of a table stand when columns share a header. Kept free of "use client", so
 * that a server can draw the table too.
 */
import type { DataColumn, DataTableState } from "./table-model.js";

/** One cell of the header: that of a column, or one that several columns share. */
export interface TableHeaderCell<Row> {
  column: DataColumn<Row>;
  /** Whether it is shared: it then has columns below it, and nothing to sort by. */
  isGroup: boolean;
  /** Which of the drawn columns it starts at, from 0. */
  at: number;
  colSpan: number;
  rowSpan: number;
  /** The side that all of its columns are pinned to. */
  pin: "start" | "end" | undefined;
}

/** The headers above each column, the outermost first. */
function headersAbove<Row>(
  columns: readonly DataColumn<Row>[],
  above: readonly DataColumn<Row>[] = [],
): [string, readonly DataColumn<Row>[]][] {
  return columns.flatMap((column) =>
    column.columns
      ? headersAbove(column.columns, [...above, column])
      : ([[column.id, above]] as [string, readonly DataColumn<Row>[]][]),
  );
}

/**
 * The rows of a table's header. `columns` are all of them as they were given, `drawn` the ones with
 * cells, in their order. A shared header whose columns stand apart is drawn over each part, and so is
 * one with some columns pinned. A column without a shared header reaches down over all rows.
 */
export function tableHeaderRows<Row>(
  columns: readonly DataColumn<Row>[],
  drawn: readonly DataColumn<Row>[],
  pinned: DataTableState["pinned"] = { start: [], end: [] },
): TableHeaderCell<Row>[][] {
  const above = new Map(headersAbove(columns));
  // One that somebody has added stands in no list, and so below no shared header.
  const headers = drawn.map(({ id }) => above.get(id) ?? []);
  const height = Math.max(0, ...headers.map(({ length }) => length)) + 1;

  return Array.from({ length: height }, (_, level) => {
    const cells: TableHeaderCell<Row>[] = [];
    for (const [at, column] of drawn.entries()) {
      const path = headers[at] ?? [];
      if (level > path.length) continue;
      const { id } = column;
      const pin = pinned.start.includes(id) ? "start" : pinned.end.includes(id) ? "end" : undefined;
      const shared = path[level];
      const last = cells.at(-1);
      if (shared && last?.column === shared && last.at + last.colSpan === at && last.pin === pin) {
        last.colSpan++;
        continue;
      }
      cells.push({
        column: shared ?? column,
        isGroup: shared !== undefined,
        at,
        colSpan: 1,
        rowSpan: shared ? 1 : height - level,
        pin,
      });
    }
    return cells;
  });
}
