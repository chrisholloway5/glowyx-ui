import type { ComponentType, HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import type { DataTableModel } from "../hooks/use-data-table.js";
import type { CellPosition, CellRange } from "../hooks/use-grid-cells.js";
import type { DataColumn, TableFeature } from "./table-model.js";

/*
 * What a data grid remembers beside its rows: where somebody is, what is marked, which cell is written in
 * and what is said of single cells. Kept out of React's state, so that a step draws the rows it touches and
 * no others.
 */

/** A cell, by its row and its column. It stays the same one when rows are sorted or come in above. */
export interface GridPlace {
  /** The id of the row. */
  id: string;
  /** The id of the column. */
  column: string;
}

/** The new value of a cell. */
export interface GridChange extends GridPlace {
  value: unknown;
  /** What was there. */
  before: unknown;
}

/**
 * Puts changes into rows, for an app that holds them as a list of plain objects whose properties are the ids of the
 * columns. The rows that change are new objects, and the others stay the same ones.
 */
export function applyGridChanges<Row extends object>(
  rows: readonly Row[],
  changes: readonly GridChange[],
  getRowId: (row: Row) => string,
): Row[] {
  const byRow = new Map<string, Record<string, unknown>>();
  for (const { id, column, value } of changes) {
    const own = byRow.get(id) ?? {};
    own[column] = value;
    byRow.set(id, own);
  }
  return rows.map((row) => {
    const own = byRow.get(getRowId(row));
    return own ? { ...row, ...own } : row;
  });
}

/** Something to say of a cell: that it is being saved, what is wrong with it, or a remark. */
export interface GridMark extends GridPlace {
  /** What people read when they come to the cell. Screen readers read it, too. */
  text?: string | undefined;
  /** The colour of its corner. Default `"info"`. */
  tone?: "info" | "warning" | "error" | undefined;
  /** It is being saved. */
  busy?: boolean | undefined;
  /** Shown in place of the row's own value, until the row has it. */
  value?: unknown | undefined;
}

/** From one corner to the one across. */
export interface GridRange {
  from: GridPlace;
  to: GridPlace;
}

/** Where an edit goes on when it is over. */
export type GridMove = "down" | "up" | "next" | "previous" | "stay";

/** What an editor is given. */
export interface GridEditorProps<Row = unknown> {
  value: unknown;
  /** The letter that somebody began with. It replaces the old value. */
  firstKey?: string | undefined;
  /** Ends the edit with a new value, and goes on to another cell. Default `"stay"`. */
  onCommit: (value: unknown, move?: GridMove) => void;
  /** Ends it, and leaves the old value. */
  onCancel: () => void;
  row: Row;
  column: DataColumn<Row>;
  /** The name for the field: "Price, Oak chair". */
  label: string;
  /** What is wrong with the value as it was. */
  error?: string | undefined;
  /** The id of what stands at the cell, such as that error or why it wasn't saved: for the field's `aria-describedby`. */
  describedBy?: string | undefined;
  locale?: Intl.LocalesArgument | undefined;
}

// biome-ignore lint/suspicious/noExplicitAny: an editor of one app knows its own rows.
type AnyRow = any; // eslint-disable-line -- as said above

/** Changes a cell in its place. */
export type GridEditor = ComponentType<GridEditorProps<AnyRow>> & {
  /** Stands in the cell all the time, as a checkbox does. */
  always?: boolean | undefined;
  /** What the cell shows while nobody writes in it, for a column without a `cell`. Default: the value as text. */
  draw?(value: unknown, column: DataColumn<AnyRow>, locale?: Intl.LocalesArgument): ReactNode;
  /** The value as a text that people can write in the cell and take to another program. Default: as it is shown. */
  write?(value: unknown, column: DataColumn<AnyRow>, locale?: Intl.LocalesArgument): string;
  /** Reads such a text, also one that was pasted. What can't be read stays the text. Default: the text. */
  parse?(text: string, column: DataColumn<AnyRow>, locale?: Intl.LocalesArgument): unknown;
  /** Says what a value should have been and isn't, such as `"number"`: it stays as it was typed, and is marked. */
  misread?(value: unknown, column: DataColumn<AnyRow>): string | undefined;
};

/** What a grid is at this moment. A new object when something changed. */
export interface DataGridState<Row> {
  /** The rows in the order they are shown. */
  rows: readonly Row[];
  /** The columns in the order they are shown. */
  columns: readonly DataColumn<Row>[];
  /** Where somebody is, counted from 0. The header is row -1. */
  active: CellPosition | null;
  /** What is marked, counted from 0. */
  range: CellRange | null;
  /** The cell that is written in, the letter it began with and what it held then. `value` is what was refused before. */
  edit:
    | (GridPlace & {
        firstKey?: string | undefined;
        before?: unknown | undefined;
        value?: unknown | undefined;
      })
    | null;
  /** The new values that the app is still saving, each shown in place of its row's own. */
  saving: readonly GridMark[];
}

/** All that can be done with a grid. The object is always the same one, so it can wait in an effect. */
export interface DataGridHandle<Row> {
  getState: () => DataGridState<Row>;
  /** Calls back after each change of the state. Returns the function that ends it. */
  subscribe: (listener: () => void) => () => void;
  getRowId: (row: Row) => string;
  /** Goes to a cell, also to one that isn't drawn. Returns `false` when there is no such cell. */
  focus: (place: GridPlace) => boolean;
  /** Scrolls to a cell, and leaves the focus where it is. */
  reveal: (place: GridPlace) => void;
  /** Marks a rectangle of cells, or nothing. */
  select: (range: GridRange | null) => void;
  /** Begins to write in a cell. Returns `false` when it can't be changed. */
  edit: (place: GridPlace, firstKey?: string) => boolean;
  /**
   * Asks the app for new values, all in one go. Cells that can't be changed are left out and counted, and so is one
   * that no longer holds its `before`. One without a `value` is emptied. `by` says who asks, for features that listen.
   */
  change: (
    changes: readonly (GridPlace & { value?: unknown | undefined; before?: unknown | undefined })[],
    by?: string,
  ) => { changes: readonly GridChange[]; skipped: number };
  /** Whether somebody may change a cell. */
  canEdit: (row: Row, column: DataColumn<Row>) => boolean;
  /** What is wrong with a cell: with its value, or why it wasn't saved. With a `value`, what would be wrong with that. */
  problem: (row: Row, column: DataColumn<Row>, value?: unknown) => string | undefined;
  /** What a cell holds: its row's value, or the one that is being saved. */
  value: (row: Row, column: DataColumn<Row>) => unknown;
  /** What a cell holds, as a text to copy. With a `value`, that one. */
  write: (row: Row, column: DataColumn<Row>, value?: unknown) => string;
  /** The value that a column makes of a text, such as a pasted one. */
  parse: (text: string, column: DataColumn<Row>) => unknown;
  /** Says something of cells, in place of what the same `source` said before. */
  mark: (source: string, marks: readonly GridMark[]) => void;
  /** Says a sentence to screen readers. */
  announce: (message: string) => void;
  /** The element with `role="grid"`. */
  element: () => HTMLElement | null;
}

/**
 * An addition to a grid, such as copying or a way back. A plain object, made by a hook. The first five parts are
 * those of a Data Table's feature, so one that changes columns, headers or cells works in both. What draws in a cell
 * is asked again when the feature is another object, so keep it the same while nothing changes.
 */
export interface GridFeature<Row>
  extends Pick<
    TableFeature<Row, DataTableModel<Row>>,
    "id" | "columns" | "head" | "headProps" | "cell" | "cellProps"
  > {
  /** Called once with the grid, when it is on the page. Returns what is to be done when it goes. */
  attach?(grid: DataGridHandle<Row>): (() => void) | undefined;
  /** A key that was pressed on a cell and that the grid itself has no use for. */
  onKeyDown?(event: KeyboardEvent<HTMLElement>, grid: DataGridHandle<Row>): void;
  /**
   * New values were asked for. `by` is `"edit"`, `"delete"` or the name that a feature gave. `saved` is what the app
   * answered: `undefined`, or a promise that is refused when the old values are back.
   */
  onChange?(changes: readonly GridChange[], by: string, saved: Promise<unknown> | undefined): void;
  /** Attributes of the `table`, such as what listens to a paste. */
  gridProps?: HTMLAttributes<HTMLTableElement> | undefined;
  /** Stands in the last cell of the range, for the pointer alone. Dragged, it makes the range larger. */
  corner?: ReactNode | undefined;
  /** Stands beside the grid, such as a dialog. */
  aside?: ReactNode | undefined;
}

/** What is to be seen of a cell, as bits of one number. */
export const sign = {
  active: 1,
  marked: 2,
  top: 4,
  bottom: 8,
  start: 16,
  end: 32,
  edited: 64,
  fixed: 128,
  /** It stands at the lower end, where nothing has room below it. */
  last: 256,
} as const;

/** What several sources say of one cell, as one. */
export type CellMark = Omit<GridMark, keyof GridPlace>;

const weight = { info: 1, warning: 2, error: 3 };

export type GridStore<Row> = ReturnType<typeof createGridStore<Row>>;

export function createGridStore<Row>() {
  let state: DataGridState<Row> = {
    rows: [],
    columns: [],
    active: null,
    range: null,
    edit: null,
    saving: [],
  };
  const listeners = new Set<() => void>();
  /** By source, and in it by the id of the row. */
  const marks = new Map<string, Map<string, GridMark[]>>();
  /** How often the marks of a row have changed. */
  const turns = new Map<string, number>();
  const tell = () => {
    for (const listener of [...listeners]) listener();
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(next: Partial<DataGridState<Row>>) {
      const news = Object.entries(next).filter(([name, value]) => {
        const last = state[name as keyof DataGridState<Row>];
        if (Object.is(value, last)) return false;
        // A place in numbers is made anew by each render. Whoever listens hears only of another one.
        return (
          name === "rows" || name === "columns" || JSON.stringify(value) !== JSON.stringify(last)
        );
      });
      if (news.length === 0) return;
      state = { ...state, ...Object.fromEntries(news) };
      tell();
    },
    mark(source: string, list: readonly GridMark[]) {
      const before = marks.get(source);
      if (!before && list.length === 0) return;
      const now = new Map<string, GridMark[]>();
      for (const each of list) {
        const beside = now.get(each.id);
        if (beside) beside.push(each);
        else now.set(each.id, [each]);
      }
      if (now.size > 0) marks.set(source, now);
      else marks.delete(source);
      for (const id of new Set([...(before?.keys() ?? []), ...now.keys()])) {
        turns.set(id, (turns.get(id) ?? 0) + 1);
      }
      const all = [...marks.values()].flatMap((byRow) => [...byRow.values()].flat());
      const saving = all.filter((each) => "value" in each);
      if (saving.length + state.saving.length > 0) state = { ...state, saving };
      tell();
    },
    /** What is said of a cell. */
    markOf(id: string, column: string): CellMark | undefined {
      let all: CellMark | undefined;
      for (const byRow of marks.values()) {
        for (const each of byRow.get(id) ?? []) {
          if (each.column !== column) continue;
          const isWorse = weight[each.tone ?? "info"] > weight[all?.tone ?? "info"];
          all = {
            ...all,
            ...("value" in each && { value: each.value }),
            tone: isWorse ? each.tone : (all?.tone ?? each.tone),
            text: [all?.text, each.text].filter(Boolean).join(" ") || undefined,
            busy: all?.busy || each.busy,
          };
        }
      }
      return all;
    },
    /** All that a row shows beside its values, as one text: the row draws again when it is another one. */
    rowKey(at: number, id: string): string {
      const { active, range, edit } = state;
      const isIn = range !== null && at >= range.start.row && at <= range.end.row;
      return [
        active?.row === at && active.column,
        isIn && `${range.start.column}-${range.end.column}`,
        isIn && at === range.start.row,
        isIn && at === range.end.row,
        edit?.id === id && edit.column,
        turns.get(id),
      ].join();
    },
    /** The signs of one cell. */
    signs(at: number, id: string, column: number, name: string): number {
      const { active, range, edit } = state;
      let signs = 0;
      if (active?.row === at && active.column === column) signs |= sign.active;
      if (edit?.id === id && edit.column === name) signs |= sign.edited;
      if (!range) return signs;
      const { start, end } = range;
      if (at < start.row || at > end.row || column < start.column || column > end.column) {
        return signs;
      }
      signs |= sign.marked;
      if (at === start.row) signs |= sign.top;
      if (at === end.row) signs |= sign.bottom;
      if (column === start.column) signs |= sign.start;
      if (column === end.column) signs |= sign.end;
      return signs;
    },
  };
}

/**
 * Whether two values are the same to a person: a list that came back from a server is another object, and what a row
 * doesn't have is as empty as `null`.
 */
export const isSameValue = (a: unknown, b: unknown): boolean =>
  Object.is(a ?? null, b ?? null) ||
  (typeof a === "object" && typeof b === "object" && JSON.stringify(a) === JSON.stringify(b));

/** What a cell holds: what is being saved, or what its row has. */
export function heldValue<Row>(
  column: DataColumn<Row>,
  row: Row,
  mark?: { value?: unknown } | undefined,
): unknown {
  if (mark && "value" in mark) return mark.value;
  return column.value ? column.value(row) : (row as Record<string, unknown> | null)?.[column.id];
}
