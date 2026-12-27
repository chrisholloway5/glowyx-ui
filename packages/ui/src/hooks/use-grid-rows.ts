"use client";

import { useMemo, useRef, useState } from "react";
import type { DataGridHandle, GridFeature } from "../lib/data-grid-store.js";
import { useStableCallback } from "./use-stable-callback.js";

/** The words for rows that come and go. Numbers come as text, written for the reader's language. */
export interface GridRowsLabels {
  /** Said aloud: "1 row added". */
  added: (count: string) => string;
  /** Said aloud: "3 rows deleted". */
  deleted: (count: string) => string;
  /** Said aloud when a promise was refused, with its error's message: "That didn't work. The list is closed." */
  failed: (reason: string | undefined) => string;
}

/** What is being done with rows. */
export type GridRowsDeed = "insert" | "duplicate" | "remove";

export interface UseGridRowsOptions<Row> {
  /** Makes an empty row, with an id that no other one has. */
  create: () => Row;
  /**
   * Put `rows` into yours behind the one with the id `after`, or at the start when it is `null`. A promise shows
   * that they are being made, and no second one can be made meanwhile.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a function that returns nothing fits as well
  onInsert?: ((rows: Row[], after: string | null) => void | Promise<unknown>) | undefined;
  /** Copy the rows with these ids, each behind its own. */
  // biome-ignore lint/suspicious/noConfusingVoidType: as above
  onDuplicate?: ((ids: string[]) => void | Promise<unknown>) | undefined;
  /** Take the rows with these ids away. Ask first, or offer a way back: the grid's history knows of no rows. */
  // biome-ignore lint/suspicious/noConfusingVoidType: as above
  onDelete?: ((ids: string[]) => void | Promise<unknown>) | undefined;
  /** The words, for another language. */
  labels?: Partial<GridRowsLabels> | undefined;
  /** For the numbers in them. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

/** A feature for `DataGrid`, and what buttons need. */
export interface GridRows<Row> extends GridFeature<Row> {
  /** Adds a row below the marked ones, and goes to its first cell that can be changed. */
  insert: () => void;
  /** Copies the rows that have a marked cell. */
  duplicate: () => void;
  /** Deletes them. */
  remove: () => void;
  /** What can be done: what you gave a function for. */
  can: Readonly<Record<GridRowsDeed, boolean>>;
  /** What is being done, for as long as your promise is on its way. */
  busy: GridRowsDeed | null;
  /** Why the last one didn't work. */
  error: string | undefined;
}

const some = (count: string) => `${count} ${count === "1" ? "row" : "rows"}`;

const defaultLabels: GridRowsLabels = {
  added: (count) => `${some(count)} added`,
  deleted: (count) => `${some(count)} deleted`,
  failed: (reason) => `That didn't work.${reason ? ` ${reason}` : ""}`,
};

/** Where somebody is on the page. */
const focusedNow = () => document.activeElement;

/** The ids of the rows with a marked cell, or of the one somebody is on. */
function markedIds<Row>(grid: DataGridHandle<Row>): string[] {
  const { rows, active, range } = grid.getState();
  const [first, last] = range ? [range.start.row, range.end.row] : [active?.row, active?.row];
  return rows.slice(Math.max(0, first ?? 0), (last ?? -1) + 1).map(grid.getRowId);
}

/**
 * Rows to add, copy and delete in a Data Grid. Give what it returns to the grid's `features`, and to
 * `DataGridRowButtons`. Ctrl and Enter add a row below.
 */
export function useGridRows<Row>(options: UseGridRowsOptions<Row>): GridRows<Row> {
  const { labels, locale } = options;
  const words = { ...defaultLabels, ...labels };
  const held = useRef<{
    grid: DataGridHandle<Row> | null;
    isBusy: boolean;
    /** A row that was made and isn't in the grid yet. Somebody wants to write in it. */
    wanted: string | null;
    /** Where the focus was then. Whoever has gone on since isn't called back. */
    focused: Element | null;
    /** The rows that were looked through for it. */
    seen: unknown;
  }>({ grid: null, isBusy: false, wanted: null, focused: null, seen: null });
  const [state, setState] = useState<Pick<GridRows<Row>, "busy" | "error">>({
    busy: null,
    error: undefined,
  });

  /** Goes to the row that was made, once the app has it in its rows. */
  const arrive = () => {
    const { grid, wanted, focused, seen } = held.current;
    if (!grid || wanted === null) return;
    const { rows, columns } = grid.getState();
    if (rows === seen) return;
    held.current.seen = rows;
    const row = rows.find((each) => grid.getRowId(each) === wanted);
    if (row === undefined) return;
    held.current.wanted = null;
    const now = focusedNow();
    if (now !== focused && now !== document.body) return;
    const column = columns.find((each) => grid.canEdit(row, each)) ?? columns[0];
    if (column) grid.focus({ id: wanted, column: column.id });
  };

  const run = useStableCallback((deed: GridRowsDeed) => {
    const { grid, isBusy } = held.current;
    if (!grid || isBusy) return;
    const { onInsert, onDuplicate, onDelete } = options;
    const ids = markedIds(grid);
    let answer: unknown;
    let say = words.added;
    let count = ids.length;
    if (deed === "insert") {
      if (!onInsert) return;
      const row = options.create();
      Object.assign(held.current, { wanted: grid.getRowId(row), focused: focusedNow() });
      count = 1;
      answer = onInsert([row], ids.at(-1) ?? null);
    } else {
      const act = deed === "remove" ? onDelete : onDuplicate;
      if (!act || count === 0) return;
      if (deed === "remove") say = words.deleted;
      answer = act(ids);
    }
    const done = () => grid.announce(say(new Intl.NumberFormat(locale).format(count)));
    setState((last) => (last.busy || last.error ? { busy: null, error: undefined } : last));
    if (typeof (answer as Promise<unknown> | undefined)?.then !== "function") return done();
    held.current.isBusy = true;
    setState({ busy: deed, error: undefined });
    (answer as Promise<unknown>).then(
      () => {
        held.current.isBusy = false;
        setState({ busy: null, error: undefined });
        done();
      },
      (reason: unknown) => {
        held.current.isBusy = false;
        held.current.wanted = null;
        const error = words.failed((reason instanceof Error && reason.message) || undefined);
        setState({ busy: null, error });
        grid.announce(error);
      },
    );
  });
  const attach = useStableCallback((grid: DataGridHandle<Row>) => {
    held.current.grid = grid;
    const end = grid.subscribe(arrive);
    return () => {
      end();
      held.current.grid = null;
    };
  });

  const insert = options.onInsert !== undefined;
  const duplicate = options.onDuplicate !== undefined;
  const remove = options.onDelete !== undefined;
  return useMemo(
    (): GridRows<Row> => ({
      id: "rows",
      attach,
      onKeyDown(event) {
        const isPlain = !event.altKey && !event.shiftKey;
        if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || !isPlain) return;
        event.preventDefault();
        run("insert");
      },
      insert: () => run("insert"),
      duplicate: () => run("duplicate"),
      remove: () => run("remove"),
      can: { insert, duplicate, remove },
      ...state,
    }),
    [attach, run, insert, duplicate, remove, state],
  );
}
