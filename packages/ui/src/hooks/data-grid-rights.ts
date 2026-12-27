"use client";

import { useCallback } from "react";
import type { GridEditor } from "../lib/data-grid-store.js";
import { formatDecimal } from "../lib/decimal-text.js";
import { columnLabel, columnValue, type DataColumn, type DataValue } from "../lib/table-model.js";
import { useSameMembers } from "./data-grid-rows.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** Said once for each name, and not for every cell. */
const warned = new Set<string>();

function warnOf(name: string) {
  if (warned.has(name)) return;
  warned.add(name);
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: a column of a DataGrid has edit: "${name}", and there is no such editor. Give the grid one with \`editors\`.`,
  );
}

/** What rows and cells are called: "Oak chair", and "Price, Oak chair". */
export function useGridNames<Row>(
  columns: readonly DataColumn<Row>[],
  show: (value: DataValue) => string | null,
) {
  const naming = columns.find(({ rowHeader }) => rowHeader);
  return useCallback(
    (row: Row, column: DataColumn<Row>) =>
      [columnLabel(column), naming && show(columnValue(naming, row))].filter(Boolean).join(", "),
    [naming, show],
  );
}

export interface GridRightsOptions<Row> {
  editors: Readonly<Record<string, GridEditor>>;
  /** Nothing in the whole grid can be changed. */
  isFixed: boolean;
  editable: boolean | ((row: Row, column: DataColumn<Row>) => boolean);
  /** What stands at a value that is no number, no date and so on. */
  misread: (kind: string) => string;
  locale: Intl.LocalesArgument | undefined;
  /** A value as it is shown. */
  show: (value: DataValue) => string | null;
}

/**
 * Which editor a column has and what follows from it: whether a cell can be changed, what is wrong with a value, and
 * how it becomes a text and is read again. No editor means fixed.
 */
export function useGridRights<Row>({
  isFixed,
  editable,
  misread,
  locale,
  show,
  ...options
}: GridRightsOptions<Row>) {
  const editors = useSameMembers(options.editors);
  const editorOf = useCallback(
    ({ edit }: DataColumn<Row>): GridEditor | undefined => {
      if (typeof edit !== "string") return edit;
      const editor = editors[edit];
      if (!editor) warnOf(edit);
      return editor;
    },
    [editors],
  );
  const canEdit = useCallback(
    (row: Row, column: DataColumn<Row>) =>
      !isFixed &&
      editorOf(column) !== undefined &&
      (typeof editable !== "function" || editable(row, column)),
    [isFixed, editable, editorOf],
  );
  const problemOf = useCallback(
    (column: DataColumn<Row>, row: Row, value: unknown): string | undefined => {
      // First, so that a check for numbers never gets a text.
      const kind = editorOf(column)?.misread?.(value, column);
      return kind ? misread(kind) : column.validate?.(value, row) || undefined;
    },
    [editorOf, misread],
  );
  return {
    editorOf,
    canEdit,
    problemOf,
    /** A value as a text for another program. Its numbers have no separators between the thousands. */
    textOf(column: DataColumn<Row>, value: unknown): string {
      const { write } = editorOf(column) ?? {};
      if (value === null || value === undefined) return "";
      if (write) return write(value, column, locale);
      return typeof value === "number"
        ? formatDecimal(String(value), { locale, useGrouping: false }) || String(value)
        : (show(value as DataValue) ?? "");
    },
    /** What a cell holds once it is emptied: what its editor makes of no text, so an empty list for a list. */
    emptyOf(column: DataColumn<Row>, value: unknown): unknown {
      if (value === null || value === undefined || value === "") return value;
      const { parse } = editorOf(column) ?? {};
      if (parse) return parse("", column, locale);
      return typeof value === "string" ? "" : typeof value === "boolean" ? false : null;
    },
    parse: (text: string, column: DataColumn<Row>): unknown => {
      const { parse } = editorOf(column) ?? {};
      return parse ? parse(text, column, locale) : text;
    },
  };
}
