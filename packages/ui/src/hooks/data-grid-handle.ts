"use client";

import { type Ref, type RefObject, useImperativeHandle, useState } from "react";
import { flushSync } from "react-dom";
import type { DataGridHandle, GridPlace, GridRange, GridStore } from "../lib/data-grid-store.js";
import type { DataColumn } from "../lib/table-model.js";
import type { GridSpots } from "./data-grid-rows.js";
import type { CellPosition } from "./use-grid-cells.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface GridHandleOptions<Row>
  extends Pick<
    DataGridHandle<Row>,
    "change" | "canEdit" | "problem" | "value" | "write" | "parse" | "announce"
  > {
  store: GridStore<Row>;
  scroller: RefObject<HTMLElement | null>;
  getRowId: (row: Row) => string;
  placeOf: (place: GridPlace) => CellPosition | null;
  goTo: (cell: CellPosition) => void;
  scrollTo: (cell: CellPosition) => void;
  setSpots: (change: (last: GridSpots) => GridSpots) => void;
  /** Whoever marks from outside says so in words of their own. */
  hush: () => void;
  startEdit: (cell: CellPosition, firstKey?: string) => boolean;
  handleRef: Ref<DataGridHandle<Row>> | undefined;
}

/** What a data grid can be asked for. The object never changes, and its functions run the newest ones. */
export function useGridHandle<Row>(options: GridHandleOptions<Row>): DataGridHandle<Row> {
  const { store, scroller, placeOf, goTo, handleRef } = options;
  const getRowId = useStableCallback((row: Row) => options.getRowId(row));
  const focus = useStableCallback((place: GridPlace) => {
    const cell = placeOf(place);
    if (cell) goTo(cell);
    return cell !== null;
  });
  const reveal = useStableCallback((place: GridPlace) => {
    const cell = placeOf(place);
    if (cell) options.scrollTo(cell);
  });
  const select = useStableCallback((range: GridRange | null) => {
    const [from, to] = [range && placeOf(range.from), range && placeOf(range.to)];
    if (range && (!from || !to)) return;
    options.hush();
    options.setSpots(({ active }) => ({
      active: from ?? active,
      range:
        from && to
          ? {
              start: { row: Math.min(from.row, to.row), column: Math.min(from.column, to.column) },
              end: { row: Math.max(from.row, to.row), column: Math.max(from.column, to.column) },
            }
          : null,
    }));
  });
  const edit = useStableCallback((place: GridPlace, firstKey?: string) => {
    const cell = placeOf(place);
    if (!cell) return false;
    // Drawn first, so that the field is there when it is to get the focus.
    flushSync(() => goTo(cell));
    return options.startEdit(cell, firstKey);
  });
  const canEdit = useStableCallback((row: Row, column: DataColumn<Row>) =>
    options.canEdit(row, column),
  );
  const problem = useStableCallback((...of: Parameters<typeof options.problem>) =>
    options.problem(...of),
  );
  const value = useStableCallback((row: Row, column: DataColumn<Row>) =>
    options.value(row, column),
  );
  const write = useStableCallback((...of: Parameters<typeof options.write>) =>
    options.write(...of),
  );
  const parse = useStableCallback((text: string, column: DataColumn<Row>) =>
    options.parse(text, column),
  );
  const { change, announce } = options;
  const [grid] = useState<DataGridHandle<Row>>(() => ({
    getState: store.getState,
    subscribe: store.subscribe,
    mark: store.mark,
    getRowId,
    focus,
    reveal,
    select,
    edit,
    change,
    canEdit,
    problem,
    value,
    write,
    parse,
    announce,
    element: () => scroller.current?.querySelector<HTMLElement>("[role=grid]") ?? null,
  }));
  useImperativeHandle(handleRef, () => grid, [grid]);
  return grid;
}
