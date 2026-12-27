"use client";

import { useRef, useState } from "react";
import {
  type DataGridHandle,
  type GridChange,
  type GridFeature,
  type GridMark,
  heldValue,
  isSameValue,
} from "../lib/data-grid-store.js";
import { type DataColumn, leafColumns } from "../lib/table-model.js";
import type { DataTableModel } from "./use-data-table.js";
import { useStableCallback } from "./use-stable-callback.js";

const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof (value as Promise<unknown> | undefined)?.then === "function";

export interface GridChangesOptions<Row> {
  table: DataTableModel<Row>;
  getState: DataGridHandle<Row>["getState"];
  mark: DataGridHandle<Row>["mark"];
  markOf: (id: string, column: string) => Omit<GridMark, "id" | "column"> | undefined;
  canEdit: (row: Row, column: DataColumn<Row>) => boolean;
  features: readonly GridFeature<Row>[];
  onCellsChange: ((changes: GridChange[]) => unknown) | undefined;
  /** What stands at a cell while it is being saved. */
  saving: string;
  /** What stands there when it was refused. */
  refused: (reason: string | undefined) => string;
  announce: (message: string) => void;
}

/**
 * Asks the app for new values, all of one deed in one list. A promise that comes back shows them as being saved, and
 * one that is refused gives the old ones back and says why.
 */
export function useGridChanges<Row>(options: GridChangesOptions<Row>) {
  // The refusals that still stand, by their cells. A new value takes them away.
  const [refused] = useState(() => new Map<string, GridMark>());
  const deeds = useRef(0);
  const nameOf = ({ id, column }: { id: string; column: string }) => `${column}\n${id}`;

  /** Finds rows by their ids. The one somebody is on comes first: one value needs no list of all of them. */
  const find = useStableCallback((ids: ReadonlySet<string>): Map<string, Row> => {
    const { getRowId, rows: all } = options.table;
    const { rows, active } = options.getState();
    const found = new Map<string, Row>();
    const near = rows[active?.row ?? 0];
    if (near !== undefined && ids.has(getRowId(near))) found.set(getRowId(near), near);
    // The rows the grid shows, and then those that a filter hides: a way back leads to them, too.
    for (const list of [rows, all]) {
      if (found.size === ids.size) break;
      for (const row of list) {
        const id = getRowId(row);
        if (ids.has(id)) found.set(id, row);
      }
    }
    return found;
  });

  const change = useStableCallback<
    Parameters<DataGridHandle<Row>["change"]>,
    ReturnType<DataGridHandle<Row>["change"]>
  >((wanted, by = "edit") => {
    const { table, features, onCellsChange, canEdit, mark, markOf } = options;
    const rows = find(new Set(wanted.map(({ id }) => id)));
    const columns = new Map(
      [...leafColumns(table.columns), ...options.getState().columns].map((each) => [each.id, each]),
    );
    const changes: GridChange[] = [];
    let skipped = 0;
    for (const each of wanted) {
      const { id, column: name, value } = each;
      const row = rows.get(id);
      const column = columns.get(name);
      if (!onCellsChange || row === undefined || !column || !canEdit(row, column)) {
        skipped += 1;
        continue;
      }
      const before = heldValue(column, row, markOf(id, name));
      if ("before" in each && !isSameValue(each.before, before)) {
        skipped += 1;
        continue;
      }
      if (!isSameValue(before, value)) changes.push({ id, column: name, value, before });
    }
    if (!onCellsChange || changes.length === 0) return { changes, skipped };

    const answer = onCellsChange(changes);
    const saved = isPromise(answer) ? answer : undefined;
    const had = refused.size;
    for (const each of changes) refused.delete(nameOf(each));
    if (refused.size !== had) mark("refused", [...refused.values()]);
    if (saved) {
      deeds.current += 1;
      const source = `saving ${deeds.current}`;
      mark(
        source,
        changes.map(({ id, column, value }) => ({
          id,
          column,
          value,
          busy: true,
          text: options.saving,
        })),
      );
      saved.then(
        () => mark(source, []),
        (error: unknown) => {
          const reason = error instanceof Error ? error.message : undefined;
          const text = options.refused(reason || undefined);
          for (const { id, column } of changes) {
            const cell: GridMark = { id, column, text, tone: "error" };
            refused.set(nameOf(cell), cell);
          }
          mark(source, []);
          mark("refused", [...refused.values()]);
          options.announce(text);
        },
      );
    }
    for (const feature of features) feature.onChange?.(changes, by, saved);
    return { changes, skipped };
  });
  return change;
}
