"use client";

import { memo, type PointerEvent, type ReactNode } from "react";
import type { DataTableModel } from "../../hooks/use-data-table.js";
import type {
  GridEditor,
  GridFeature,
  GridMove,
  GridPlace,
  GridStore,
} from "../../lib/data-grid-store.js";
import {
  columnValue,
  type DataColumn,
  type DataValue,
  type TableCellContext,
} from "../../lib/table-model.js";

/** What cells are drawn from beside their own row. All cells draw again when it is another one. */
export interface GridView {
  /** Begins the ids in the grid. */
  id: string;
  store: GridStore<unknown>;
  /** The table as it is now. */
  table: () => DataTableModel<unknown>;
  features: readonly GridFeature<unknown>[];
  size: "sm" | "md" | "lg";
  lines: "grid" | "rows";
  hasNumbers: boolean;
  /** Whether a range can be marked, and not one cell alone. */
  isWide: boolean;
  /** Nothing in the whole grid can be changed: the grid says so, and not each cell. */
  isFixed: boolean;
  locale: Intl.LocalesArgument | undefined;
  write: (value: DataValue) => string | null;
  count: (value: number) => string;
  editorOf: (column: DataColumn<unknown>) => GridEditor | undefined;
  /** What a cell is called: "Price, Oak chair". */
  nameOf: (row: unknown, column: DataColumn<unknown>) => string;
  commit: (place: GridPlace, value: unknown, move?: GridMove) => void;
  cancel: () => void;
  /** Takes hold of a handle at a corner of the range. */
  press: (corner: "start" | "end", event: PointerEvent<HTMLElement>) => void;
  /** What is wrong with a value. */
  problemOf: (column: DataColumn<unknown>, row: unknown, value: unknown) => string | undefined;
}

/** What sorting and an app's `cell` make of it: a list or an object is nothing. */
const plainValue = (value: unknown) =>
  columnValue({ id: "", header: "", value: () => value as DataValue }, null);

/** What the app's own functions are told of a cell. Nothing in it draws the cell again. */
export const contextOf = (
  view: GridView,
  id: string,
  column: DataColumn<unknown>,
  value: unknown,
): TableCellContext<unknown> => ({
  id,
  column,
  value: plainValue(value),
  get table() {
    return view.table();
  },
});

/** Whether what a cell shows can depend on more of its row than on its own value. */
export const readsRow = (view: GridView, column: DataColumn<unknown>) =>
  column.cell !== undefined ||
  view.features.some(({ cell, cellProps }) => cell || cellProps) ||
  // Its field is named after the row.
  view.editorOf(column)?.always === true;

interface ContentProps {
  view: GridView;
  row: unknown;
  id: string;
  column: DataColumn<unknown>;
  value: unknown;
}

/** What stands in a cell. By itself, so that a step from cell to cell never calls the app's `cell`. */
export const CellContent = memo(
  function CellContent({ view, row, id, column, value }: ContentProps) {
    const context = contextOf(view, id, column, value);
    const draw = view.editorOf(column)?.draw;
    let content: ReactNode;
    if (column.cell) content = column.cell(row, context);
    else if (draw && value !== null && value !== undefined) {
      content = draw(value, column, view.locale);
    } else {
      const text = view.write(context.value);
      // By itself: among Arabic the parts of "24 Dec 2026" would change their places.
      content = text === null ? null : <bdi suppressHydrationWarning>{text}</bdi>;
    }
    for (const { cell } of view.features) if (cell) content = cell(row, context, content);
    return content;
  },
  (a, b) =>
    a.view === b.view &&
    a.id === b.id &&
    a.column === b.column &&
    Object.is(a.value, b.value) &&
    (a.row === b.row || !readsRow(b.view, b.column)),
);
