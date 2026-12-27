"use client";

import { useInsertionEffect, useMemo, useState } from "react";
import type { GridFeature } from "../lib/data-grid-store.js";
import type { DataColumn, DataTableState } from "../lib/table-model.js";
import type { DataTableModel } from "./use-data-table.js";
import type { CellPosition, CellRange } from "./use-grid-cells.js";

/*
 * What keeps a data grid still while its rows change under somebody: the order of the rows, and the cells that
 * are in use.
 */

type Question = Pick<DataTableState, "sort" | "filters" | "search" | "page" | "pageSize">;

/** What somebody asked the table for. Another answer to the same question is no reason to move rows. */
const questionOf = ({ sort, filters, search, page, pageSize }: DataTableState): Question => ({
  sort,
  filters,
  search,
  page,
  pageSize,
});
const isSame = (a: Question, b: Question) =>
  (Object.keys(a) as (keyof Question)[]).every((name) => a[name] === b[name]);

/** Holds a value from one render to the next, which a render may read. */
export function memory<T>(value: T) {
  let held = value;
  return {
    read: () => held,
    hold(next: T) {
      held = next;
    },
  };
}

/** The value of the last render, for as long as the new one has the same members. */
export function useSameMembers<T extends object>(value: T): T {
  const [last] = useState(() => memory(value));
  const before = last.read();
  const names = Object.keys(value) as (keyof T)[];
  const isAlike =
    names.length === Object.keys(before).length &&
    names.every((name) => Object.is(before[name], value[name]));
  const kept = isAlike ? before : value;
  useInsertionEffect(() => last.hold(kept));
  return kept;
}

const KINDS = ["number", "date", "link", "choice", "boolean", ""];

/** A label's function for as long as it says the same: many apps write their words anew in each draw. */
export function useSameWords(say: (kind: string) => string): (kind: string) => string {
  const [last] = useState(() => memory(say));
  const before = last.read();
  const kept = KINDS.every((kind) => before(kind) === say(kind)) ? before : say;
  useInsertionEffect(() => last.hold(kept));
  return kept;
}

const DRAWN = ["id", "columns", "head", "headProps", "cell", "cellProps", "corner"] as const;

/** The features that the columns and cells are drawn with. The same list for as long as nothing in them that draws is new. */
export function useDrawnFeatures<Row>(
  features: readonly GridFeature<Row>[],
): readonly GridFeature<Row>[] {
  const [last] = useState(() => memory(features));
  const before = last.read();
  const isAlike =
    features.length === before.length &&
    features.every((each, at) => DRAWN.every((name) => each[name] === before[at]?.[name]));
  const kept = isAlike ? before : features;
  useInsertionEffect(() => last.hold(kept));
  return kept;
}

/** Puts changed rows into the order that is shown, and new ones behind the row they follow in `rows`. */
function merge<Row>(
  shown: readonly Row[],
  known: ReadonlySet<string>,
  rows: readonly Row[],
  idOf: (row: Row) => string,
): readonly Row[] {
  const now = new Map(rows.map((row) => [idOf(row), row]));
  /** New rows, by the id of the one before them. */
  const added = new Map<string | null, Row[]>();
  let count = 0;
  let last: string | null = null;
  for (const [id, row] of now) {
    if (known.has(id)) {
      last = id;
      continue;
    }
    count += 1;
    const beside = added.get(last);
    if (beside) beside.push(row);
    else added.set(last, [row]);
  }
  const ids = shown.map(idOf);
  const isShown = new Set(ids);
  const next: Row[] = [];
  // Behind one that isn't shown, a new row would be nowhere. It is shown at the end then.
  const lost: Row[] = [];
  for (const [id, list] of added) if (id !== null && !isShown.has(id)) lost.push(...list);
  next.push(...(added.get(null) ?? []));
  for (const id of ids) {
    const row = now.get(id);
    if (row !== undefined) next.push(row);
    next.push(...(added.get(id) ?? []));
  }
  next.push(...lost);
  return count === 0 && next.length === shown.length && next.every((row, at) => row === shown[at])
    ? shown
    : next;
}

/** What was shown last, and of which table. */
interface Shown<Row> {
  table: DataTableModel<Row>;
  rows: readonly Row[];
  /** The ids of all rows of that table, once they were needed. */
  known?: ReadonlySet<string> | undefined;
}

function showRows<Row>(before: Shown<Row>, table: DataTableModel<Row>): Shown<Row> {
  if (before.table === table) return before;
  const { rows, pageRows, state, mode, getRowId } = table;
  const isPlain =
    mode === "server" ||
    (state.sort.length === 0 && state.filters.length === 0 && !state.search.trim());
  if (isPlain || !isSame(questionOf(before.table.state), questionOf(state))) {
    return { table, rows: pageRows };
  }
  if (before.table.rows === rows) return { ...before, table };
  const known = before.known ?? new Set(before.table.rows.map(before.table.getRowId));
  const fresh = rows.filter((row) => !known.has(getRowId(row))).length;
  // Most of them are new: that is another list, or the first one that came.
  if (fresh * 2 > rows.length) return { table, rows: pageRows };
  return {
    table,
    rows: merge(before.rows, known, rows, getRowId),
    known: fresh === 0 && known.size === rows.length ? known : undefined,
  };
}

/**
 * The rows that a grid shows. While somebody fills it in they stay where they are, also one that a filter would
 * hide now, until the sort, a filter, the search or the page is another one.
 */
export function useSteadyRows<Row>(table: DataTableModel<Row>): readonly Row[] {
  const [last] = useState(() => memory<Shown<Row>>({ table, rows: table.pageRows }));
  const before = last.read();
  // The same list also when React draws twice before anything is on the page.
  const now = useMemo(() => showRows(before, table), [before, table]);
  useInsertionEffect(() => last.hold(now));
  return now.rows;
}

export interface GridSpots {
  active: CellPosition;
  range: CellRange | null;
}

/**
 * Where somebody is and what is marked, in numbers. Both go along when rows come in above or columns change
 * places. After a new sort or another page the cell stays where it was on the page, and nothing is marked. A cell that
 * somebody writes in goes with its row then, too.
 */
export function useGridSpots<Row>(
  rows: readonly Row[],
  columns: readonly DataColumn<Row>[],
  { state, getRowId }: DataTableModel<Row>,
  begin: () => GridSpots,
  isWriting: () => boolean,
): [GridSpots, (change: (last: GridSpots) => GridSpots) => void] {
  const question = questionOf(state);
  const [held, setHeld] = useState(() => ({ rows, columns, question, spots: begin() }));
  let { spots } = held;
  const isSameQuestion = isSame(held.question, question);
  if (held.rows !== rows || held.columns !== columns || !isSameQuestion) {
    const rowNow = (at: number) => {
      const row = held.rows[at];
      if (at < 0 || row === undefined || !(isSameQuestion || isWriting())) return at;
      const id = getRowId(row);
      const there = rows[at];
      if (there !== undefined && getRowId(there) === id) return at;
      return rows.findIndex((each) => getRowId(each) === id);
    };
    const columnNow = (at: number) => {
      const id = held.columns[at]?.id;
      return columns[at]?.id === id ? at : columns.findIndex((each) => each.id === id);
    };
    const { active, range } = spots;
    const row = rowNow(active.row);
    const column = columnNow(active.column);
    // Its row is gone: the one that has moved up there is the next best.
    const next = {
      row: row < 0 && active.row >= 0 ? active.row : row,
      column: column < 0 ? active.column : column,
    };
    let marked: CellRange | null = null;
    if (range && isSameQuestion) {
      const [top, bottom] = [rowNow(range.start.row), rowNow(range.end.row)];
      const [start, end] = [columnNow(range.start.column), columnNow(range.end.column)];
      if (Math.min(top, bottom, start, end) >= 0) {
        marked = {
          start: { row: Math.min(top, bottom), column: Math.min(start, end) },
          end: { row: Math.max(top, bottom), column: Math.max(start, end) },
        };
      }
    }
    spots = { active: next, range: marked };
    setHeld({ rows, columns, question, spots });
  }
  return [
    spots,
    (change) =>
      setHeld((last) => {
        const next = change(last.spots);
        return next === last.spots ? last : { ...last, spots: next };
      }),
  ];
}
