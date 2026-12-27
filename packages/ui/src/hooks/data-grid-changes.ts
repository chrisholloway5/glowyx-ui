"use client";

import { useRef, useState } from "react";
import {
  type DataGridHandle,
  type GridChange,
  type GridFeature,
  type GridMark,
  type GridPlace,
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
  emptyOf: (column: DataColumn<Row>, value: unknown) => unknown;
  features: readonly GridFeature<Row>[];
  onCellsChange: ((changes: GridChange[]) => unknown) | undefined;
  /** What stands at a cell while it is being saved. */
  saving: string;
  /** What stands there when it was refused. */
  refused: (reason: string | undefined) => string;
  /** What a cell is called. */
  nameOf: (row: Row, column: DataColumn<Row>) => string;
  announce: (message: string) => void;
}

/**
 * Asks the app for new values, all of one deed in one list. A promise that comes back shows them as being saved, and
 * one that is refused gives the old ones back and says why.
 */
export function useGridChanges<Row>(options: GridChangesOptions<Row>) {
  // The refusals that still stand, by their cells. A new value takes them away.
  const [refused] = useState(() => new Map<string, { mark: GridMark; value: unknown }>());
  const deeds = useRef(0);
  /** What the deeds on their way have said of their cells. */
  const [saving] = useState(() => new Map<number, GridMark[]>());
  /** The last deed that wanted something of a cell. The answer to an older one says nothing of it any more. */
  const [newest] = useState(() => new Map<string, number>());
  const keyOf = ({ id, column }: GridPlace) => `${column}\n${id}`;

  const forget = useStableCallback((cells: readonly GridPlace[]) => {
    const had = refused.size;
    for (const cell of cells) refused.delete(keyOf(cell));
    if (refused.size !== had) showRefused();
  });
  const showRefused = () =>
    options.mark(
      "refused",
      [...refused.values()].map(({ mark }) => mark),
    );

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
    const same: GridPlace[] = [];
    let skipped = 0;
    for (const each of wanted) {
      const { id, column: name } = each;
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
      const value = "value" in each ? each.value : options.emptyOf(column, before);
      if (isSameValue(before, value)) same.push(each);
      else changes.push({ id, column: name, value, before });
    }
    // Also where somebody is content with the value that stands there.
    forget([...same, ...changes]);
    if (!onCellsChange || changes.length === 0) return { changes, skipped };

    const answer = onCellsChange(changes);
    const saved = isPromise(answer) ? answer : undefined;
    deeds.current += 1;
    const deed = deeds.current;
    const isNewest = (cell: GridPlace) => newest.get(keyOf(cell)) === deed;
    const show = (of: number, marks: GridMark[]) => {
      if (marks.length > 0) saving.set(of, marks);
      else saving.delete(of);
      mark(`saving ${of}`, marks);
      if (saving.size === 0) newest.clear();
    };
    if (saved || saving.size > 0) for (const each of changes) newest.set(keyOf(each), deed);
    /** The rows have these values now. An older one that is still on its way must not come back over them. */
    const arrive = () => {
      for (const [of, marks] of saving) {
        const left = marks.filter((cell) => !isNewest(cell));
        if (of < deed && left.length < marks.length) show(of, left);
      }
    };
    if (!saved) arrive();
    else {
      show(
        deed,
        changes.map(({ id, column, value }) => ({
          id,
          column,
          value,
          busy: true,
          text: options.saving,
        })),
      );
      saved.then(
        () => {
          arrive();
          show(deed, []);
        },
        (error: unknown) => {
          const reason = error instanceof Error ? error.message : undefined;
          const text = options.refused(reason || undefined);
          const lost = changes.filter(isNewest);
          for (const { id, column, value } of lost) {
            const cell: GridMark = { id, column, text, tone: "error" };
            refused.set(keyOf(cell), { mark: cell, value });
          }
          show(deed, []);
          if (lost.length === 0) return;
          showRefused();
          // By then people are somewhere else.
          const [first, more] = lost;
          const row = first && !more && rows.get(first.id);
          const column = columns.get(first?.column ?? "");
          options.announce(row && column ? `${options.nameOf(row, column)}: ${text}` : text);
        },
      );
    }
    for (const feature of features) feature.onChange?.(changes, by, saved);
    return { changes, skipped };
  });
  return {
    change,
    /** What was wanted of a cell and refused, for whoever tries again. */
    refusedAt: (cell: GridPlace) => refused.get(keyOf(cell)),
    /** What was refused is no longer wanted. */
    forget,
  };
}
