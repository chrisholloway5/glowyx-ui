"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import {
  type DataGridHandle,
  type GridEditor,
  type GridMove,
  type GridPlace,
  type GridStore,
  heldValue,
  isSameValue,
} from "../lib/data-grid-store.js";
import type { DataColumn } from "../lib/table-model.js";
import type { CellPosition, CellRange } from "./use-grid-cells.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface GridEditOptions<Row> {
  store: GridStore<Row>;
  rows: readonly Row[];
  columns: readonly DataColumn<Row>[];
  getRowId: (row: Row) => string;
  placeOf: (place: GridPlace) => CellPosition | null;
  canEdit: (row: Row, column: DataColumn<Row>) => boolean;
  editorOf: (column: DataColumn<Row>) => GridEditor | undefined;
  /** What is wrong with a value. */
  problemOf: (column: DataColumn<Row>, row: Row, value: unknown) => string | undefined;
  /** What a cell is called. */
  nameOf: (row: Row, column: DataColumn<Row>) => string;
  change: DataGridHandle<Row>["change"];
  refusedAt: (place: GridPlace) => { value: unknown } | undefined;
  forget: (places: readonly GridPlace[]) => void;
  reveal: (cell: CellPosition) => void;
  focus: (cell: CellPosition) => void;
  say: (message: string) => void;
  write: (value: unknown) => string;
  count: (value: number) => string;
  words: {
    fixed: string;
    gone: string;
    overwritten: (value: string) => string;
    emptied: (count: string, skipped: string | undefined) => string;
  };
}

/** How long the hands rest before a letter is a new word, in milliseconds. */
const REST = 1000;

/** Writing in a cell of a data grid, from the first letter to the cell where it goes on, and emptying many. */
export function useGridEdit<Row>(options: GridEditOptions<Row>) {
  const { store, rows, columns, getRowId, placeOf, canEdit, focus, say, words } = options;
  /** Where a run of Tabs began, and where it is now. */
  const run = useRef<{ column: number; at: CellPosition } | null>(null);
  // An arrow key went elsewhere, or Escape took the mark away.
  useIsomorphicLayoutEffect(() => {
    const { active, range } = store.getState();
    const at = run.current?.at;
    if (!range || at?.row !== active?.row || at?.column !== active?.column) run.current = null;
  });

  const start = (cell: CellPosition, firstKey?: string): boolean => {
    const row = rows[cell.row];
    const column = columns[cell.column];
    if (row === undefined || !column) return false;
    if (!canEdit(row, column)) {
      say(words.fixed);
      return false;
    }
    // Its field stands there anyway.
    if (options.editorOf(column)?.always) return false;
    options.reveal(cell);
    line.current = cell.row;
    const place = { id: getRowId(row), column: column.id };
    const before = heldValue(column, row, store.markOf(place.id, place.column));
    // Nobody has to type again what couldn't be saved. A letter begins a new value all the same.
    const lost = firstKey === undefined && options.refusedAt(place);
    const edit = { ...place, before, firstKey, ...(lost && { value: lost.value }) };
    // At once: the next letter has to find the field, and a phone shows its keys only within the press itself.
    flushSync(() => store.set({ edit }));
    return true;
  };

  /**
   * The cell that got the focus when the one somebody wrote in went from under them. The rest of the word isn't meant
   * for it.
   */
  const spill = useRef({ at: null as CellPosition | null, until: 0 });
  const isSpill = ({ row, column }: CellPosition): boolean => {
    const { at, until } = spill.current;
    const now = performance.now();
    if (at?.row !== row || at.column !== column || now > until) return false;
    // Until the hands rest for a moment, or somebody goes elsewhere.
    spill.current.until = now + REST;
    return true;
  };

  /** The row that is written in, as it was drawn last. */
  const line = useRef(-1);
  // Its row or its column is gone, or it was locked.
  useIsomorphicLayoutEffect(() => {
    const { edit, active } = store.getState();
    if (!edit) return;
    const cell = placeOf(edit);
    if (cell && canEdit(rows[cell.row] as Row, columns[cell.column] as DataColumn<Row>)) {
      // The rows were sorted anew, and people want to see what they write.
      if (cell.row !== line.current) options.reveal(cell);
      line.current = cell.row;
      return;
    }
    store.set({ edit: null });
    spill.current = { at: active, until: performance.now() + REST };
    say(cell ? words.fixed : words.gone);
  }, [rows, columns, canEdit]);

  /** The next cell in the row that can be changed, or in the rows after it. */
  const nextFree = ({ row, column }: CellPosition, by: 1 | -1): CellPosition | null => {
    // Not for ever, where all of a hundred thousand rows are fixed.
    for (let steps = 0; steps < 10 * columns.length; steps++) {
      column += by;
      if (!(column in columns)) {
        row += by;
        column = by > 0 ? 0 : columns.length - 1;
      }
      const [there, at] = [rows[row], columns[column]];
      if (there === undefined || !at) return null;
      if (canEdit(there, at)) return { row, column };
    }
    return null;
  };

  const goOn = (cell: CellPosition, move: GridMove) => {
    const began = run.current?.column ?? cell.column;
    if (move === "next" || move === "previous") {
      const at = nextFree(cell, move === "next" ? 1 : -1) ?? cell;
      run.current = { column: began, at };
      return focus(at);
    }
    run.current = null;
    const row = cell.row + (move === "down" ? 1 : -1);
    // After a run of Tabs back to where it began, as people fill in one row after the other.
    const column = move === "down" ? began : cell.column;
    focus(row in rows ? { row, column } : cell);
  };

  const commit = useStableCallback((place: GridPlace, value: unknown, move: GridMove = "stay") => {
    const { edit } = store.getState();
    const isField = edit?.id === place.id && edit.column === place.column;
    const cell = placeOf(place);
    const column = columns[cell?.column ?? -1];
    const row = rows[cell?.row ?? -1] as Row;
    const now = column && heldValue(column, row, store.markOf(place.id, place.column));
    if (isField) store.set({ edit: null });
    options.change([{ ...place, value }]);
    if (column && isField && !isSameValue(value, now)) {
      // Somebody else had written there meanwhile. The one who typed last wins, and it stands at the cell.
      const lost = isSameValue(edit.before, now) ? "" : words.overwritten(options.write(now));
      store.mark("overwritten", lost ? [{ ...place, text: lost }] : []);
      // The next cell has the focus by then, so that nobody would hear what is said of this one.
      const news = [options.problemOf(column, row, value), lost].filter(Boolean).join(". ");
      if (news) say(`${options.nameOf(row, column)}: ${news}`);
    }
    if (cell && move !== "stay") goOn(cell, move);
  });

  return {
    start,
    /** The same for a key pressed on a cell. */
    type(cell: CellPosition, firstKey?: string) {
      if (!isSpill(cell)) start(cell, firstKey);
    },
    isSpill,
    commit,
    cancel: useStableCallback(() => {
      const { edit } = store.getState();
      if (edit && "value" in edit) options.forget([edit]);
      store.set({ edit: null });
    }),
    /** Whether somebody writes in a cell now. The keys are the field's then. */
    isOn: () => store.getState().edit !== null,
    /**
     * Tab on a cell of a run that nobody writes in: on to the next one, as people leave some of a row as they are.
     * `false` where there is none, and Tab leaves the grid.
     */
    pass(by: 1 | -1): boolean {
      const last = run.current;
      const at = last && nextFree(last.at, by);
      if (!at) return false;
      last.at = at;
      focus(at);
      return true;
    },
    /** The next Enter goes straight down again. */
    endRun() {
      run.current = null;
    },
    /** Empties the cells of a rectangle in one go. */
    empty({ start: { row: top, column: left }, end }: CellRange) {
      if (top < 0) return;
      const wanted = rows
        .slice(top, end.row + 1)
        .flatMap((row) =>
          columns.slice(left, end.column + 1).map(({ id }) => ({ id: getRowId(row), column: id })),
        );
      const { changes, skipped } = options.change(wanted, "delete");
      const { length } = changes;
      if (length > 0)
        say(words.emptied(options.count(length), skipped ? options.count(skipped) : undefined));
      else if (skipped > 0) say(words.fixed);
    },
  };
}
