"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import type { DataGridHandle, DataGridState } from "../lib/data-grid-store.js";

/** The grid around a part. */
export const DataGridContext = createContext<DataGridHandle<unknown> | null>(null);

/**
 * The Data Grid around a part of yours. The object is always the same one and draws nothing again: ask it in events
 * and effects.
 */
export function useDataGrid<Row = unknown>(): DataGridHandle<Row> {
  const grid = useContext(DataGridContext);
  if (!grid) throw new Error("useDataGrid must be inside DataGrid.");
  return grid as unknown as DataGridHandle<Row>;
}

/**
 * Something of the grid's state, such as `(state) => state.range`. The part draws again when that is another one, so
 * give back what stands in the state, or a number or a text made of it, and no new object.
 */
export function useDataGridState<T, Row = unknown>(select: (state: DataGridState<Row>) => T): T {
  const { subscribe, getState } = useDataGrid<Row>();
  const read = () => select(getState());
  return useSyncExternalStore(subscribe, read, read);
}
