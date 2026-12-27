"use client";

import { useCallback } from "react";
import type { GridEditor } from "../lib/data-grid-store.js";
import type { DataColumn } from "../lib/table-model.js";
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

export interface GridRightsOptions<Row> {
  editors: Readonly<Record<string, GridEditor>>;
  /** Nothing in the whole grid can be changed. */
  isFixed: boolean;
  editable: boolean | ((row: Row, column: DataColumn<Row>) => boolean);
  /** What stands at a value that is no number, no date and so on. */
  misread: (kind: string) => string;
}

/** Which editor a column has, whether a cell can be changed and what is wrong with it. No editor means fixed. */
export function useGridRights<Row>({
  isFixed,
  editable,
  misread,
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
      const own = column.validate?.(value, row);
      const kind = own ? undefined : editorOf(column)?.misread?.(value);
      return own || (kind && misread(kind));
    },
    [editorOf, misread],
  );
  return { editorOf, canEdit, problemOf };
}
