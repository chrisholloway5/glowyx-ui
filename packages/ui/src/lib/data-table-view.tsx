/**
 * What Data Table and Data Table Cards have in common: how a value is written, which press is meant for a
 * row, how rows are ticked, and what is said and shown while rows load, when there are none and when
 * something went wrong. Only client components import it, so it has no "use client" of its own.
 */
import { type MouseEvent, type ReactNode, useEffect, useMemo, useRef } from "react";
import { Alert, AlertDescription } from "../components/ui/alert.js";
import { AlertActions } from "../components/ui/alert-actions.js";
import { Button } from "../components/ui/button.js";
import { useAnnounce } from "../hooks/use-announce.js";
import type { DataTableModel } from "../hooks/use-data-table.js";
import { useHydrated } from "../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../hooks/use-stable-callback.js";
import { handFocusOn } from "./hand-focus-on.js";
import { columnLabel, type DataColumn, type DataValue } from "./table-model.js";

/** The words that both of them say. */
export interface TableViewLabels {
  /** The name of the checkbox for the whole page. Default "Select all rows on this page". */
  selectPage: string;
  /** The name of a row's checkbox or radio button: "Select INV-1042". */
  selectRow: (row: string) => string;
  /** The name of all of these when there is none for the page. Default "Select". */
  select: string;
  /** Said aloud after a sort: "Sorted by Amount, descending, then by Date, ascending". */
  sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) => string;
  /** Said aloud when the table is sorted by nothing. Default "Not sorted". */
  unsorted: string;
  /** Said aloud after a search: "12 of 340 rows match". `total` is only there when it is known. */
  matching: (count: string, total: string | undefined) => string;
  /** There are no rows at all. Default "Nothing here yet". */
  empty: string;
  /** There are rows, but the search or a filter hides them all. Default "Nothing matches". */
  noMatches: string;
  /** The button that takes the search and the filters away. Default "Clear filters". */
  clear: string;
  /** The button that calls `onRetry`. Default "Try again". */
  retry: string;
  /** Said aloud while the first rows are on their way. Default "Loading". */
  loading: string;
  /** What a column without a `cell` writes for `true`. Default "Yes". */
  yes: string;
  /** And for `false`. Default "No". */
  no: string;
}

const directions = { ascending: "ascending", descending: "descending" };
export const tableViewLabels: TableViewLabels = {
  selectPage: "Select all rows on this page",
  selectRow: (row) => `Select ${row}`,
  select: "Select",
  sorted: (columns) =>
    `Sorted by ${columns.map(({ column, direction }) => `${column}, ${directions[direction]}`).join(", then by ")}`,
  unsorted: "Not sorted",
  matching: (count, total) =>
    total
      ? `${count} of ${total} rows match`
      : count === "1"
        ? "1 row matches"
        : `${count} rows match`,
  empty: "Nothing here yet",
  noMatches: "Nothing matches",
  clear: "Clear filters",
  retry: "Try again",
  loading: "Loading",
  yes: "Yes",
  no: "No",
};

// ---- Values.

export interface TableText {
  /** A value as a column without a `cell` shows it. Null for nothing. */
  write: (value: DataValue) => string | null;
  /** How many there are. */
  count: (value: number) => string;
}

/** Writes values in the reader's language. */
export function useTableText({
  locale,
  yes,
  no,
}: {
  locale: Intl.LocalesArgument | undefined;
  yes: string;
  no: string;
}): TableText {
  const hydrated = useHydrated();
  // A server doesn't know the reader's language and time zone, so both begin with the same ones.
  return useMemo(() => {
    const language = locale ?? (hydrated ? undefined : "en-US");
    const numbers = new Intl.NumberFormat(language, {
      // It may be a year or an order's number. An amount has a `cell` of its own.
      useGrouping: false,
      maximumFractionDigits: 20,
    });
    const days = new Intl.DateTimeFormat(language, {
      dateStyle: "medium",
      timeZone: hydrated ? undefined : "UTC",
    });
    const counts = new Intl.NumberFormat(language);
    return {
      count: (value: number) => counts.format(value),
      write: (value: DataValue): string | null => {
        if (value === null || value === undefined) return null;
        if (typeof value === "number") return numbers.format(value);
        if (typeof value === "boolean") return value ? yes : no;
        return value instanceof Date ? days.format(value) : value;
      },
    };
  }, [locale, hydrated, yes, no]);
}

// ---- Presses and ticks.

/** The least that a finger finds, round a checkbox of 16px. */
export const tickReach =
  "relative after:absolute after:-inset-2.5 after:content-[''] forced-colors:after:hidden";

/** What a press in a row is meant for, and not for the row. */
const pressable =
  "a,button,input,select,textarea,label,summary,[role=button],[role=checkbox],[role=radio],[role=switch],[tabindex],[contenteditable],[data-select]";

/** With Shift the browser would mark the text between two presses. The focus still comes. */
export function keepText(event: MouseEvent<HTMLElement>, control: HTMLElement | null): void {
  if (!event.shiftKey) return;
  event.preventDefault();
  control?.focus();
}

/** Whether a press is meant for the row that listens to it, a `row` in CSS, and not for something in it. */
export function isForRow(event: MouseEvent<HTMLElement>, row = "tr"): boolean {
  const { currentTarget: own, detail } = event;
  const target = event.target as Element;
  // What is portalled out of the row, such as a menu, isn't in it, though its events come by here.
  if (event.defaultPrevented || target.closest(row) !== own) return false;
  const stop = target.closest(pressable);
  if (stop && stop !== own && own.contains(stop)) return false;
  // Somebody has marked a text in it, to copy it.
  const selection = detail > 0 && own.ownerDocument.getSelection();
  return !(selection && !selection.isCollapsed && own.contains(selection.anchorNode));
}

/** Ticks a row, and with Shift all from the last one that was ticked. */
export function useRowTicks<Row>(
  table: DataTableModel<Row>,
): (id: string, selected: boolean, event: Event) => void {
  const last = useRef<string | null>(null);
  return useStableCallback((id: string, selected: boolean, event: Event) => {
    const from = last.current;
    last.current = id;
    if ((event as Partial<globalThis.MouseEvent>).shiftKey && from !== null) {
      const ids = table.pageRows.map(table.getRowId);
      const ends = [ids.indexOf(from), ids.indexOf(id)].sort((a, b) => a - b) as [number, number];
      if (ends[0] >= 0) return table.toggleRow(ids.slice(ends[0], ends[1] + 1), selected);
    }
    table.toggleRow(id, selected);
  });
}

// ---- What stands in place of the rows, and what is said.

/** A sentence in place of the rows, with a button that leads out. */
function Message({ children, action }: { children: ReactNode; action?: ReactNode }) {
  // What people have made for the place, such as an EmptyState, has its own look.
  if (typeof children !== "string" && typeof children !== "number") return children;
  return (
    <div
      data-slot="data-table-empty"
      className="flex min-h-32 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-muted-foreground"
    >
      <p data-slot="data-table-empty-text">{children}</p>
      {action}
    </div>
  );
}

/** A button that goes with the message it stands in. The focus goes on from there. */
function LastButton({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = box.current;
    return () => {
      if (element) handFocusOn(element);
    };
  }, []);
  return (
    <span ref={box} data-slot="data-table-button" className="contents">
      <Button variant="outline" size="sm" onClick={onPress}>
        {children}
      </Button>
    </span>
  );
}

/** Says a new order, and how many rows a search leaves, once they are there. */
function useNews(
  table: DataTableModel<unknown>,
  words: TableViewLabels,
  count: (value: number) => string,
  { isLoading, isFirst }: { isLoading: boolean; isFirst: boolean },
): { say: () => void; region: ReactNode } {
  const { announce, region } = useAnnounce();
  const { sort, search } = table.state;
  const told = useRef({ sort, search });
  /** The rows there were when somebody searched. A server hasn't answered while they are the same. */
  const asked = useRef<readonly unknown[] | null>(null);

  useEffect(() => {
    if (isFirst) announce(words.loading);
  }, [isFirst, announce, words.loading]);

  useEffect(() => {
    const before = told.current;
    told.current = { sort, search };
    if (before.search !== search) asked.current = table.rows;
    const isServer = table.mode === "server";
    const { rowCount } = table;
    if (asked.current && !isLoading && !(isServer && asked.current === table.rows)) {
      asked.current = null;
      if (rowCount === undefined) return;
      const total = isServer || rowCount === table.rows.length ? undefined : table.rows.length;
      return announce(words.matching(count(rowCount), total === undefined ? total : count(total)));
    }
    if (before.sort === sort) return;
    announce(sort.length === 0 ? words.unsorted : words.sorted(sortedBy(table)));
  });
  const say = useStableCallback(() => {
    asked.current = table.rows;
  });
  return { say, region };
}

/** The plain names of all columns, by their ids. */
function columnNames(columns: readonly DataColumn<unknown>[]): Map<string, string> {
  return new Map(
    columns.flatMap((column) => [
      [column.id, columnLabel(column)] as const,
      ...(column.columns ? columnNames(column.columns) : []),
    ]),
  );
}

/** What the table is sorted by, for a sentence. */
export function sortedBy({ state, columns }: DataTableModel<unknown>) {
  const names = columnNames(columns);
  return state.sort.map(({ column, direction }) => ({
    column: names.get(column) ?? column,
    direction,
  }));
}

export interface TableNoticeOptions {
  words: TableViewLabels;
  count: (value: number) => string;
  /** How many entries are shown now. */
  shown: number;
  loading: boolean;
  error: ReactNode | undefined;
  onRetry: (() => void) | undefined;
  empty: ReactNode | undefined;
  noMatches: ReactNode | undefined;
}

export interface TableNotice {
  /** Stands in place of the rows. `undefined` while there are rows or they are on their way. */
  message: ReactNode;
  /** What went wrong, above the rows that are there. */
  alert: ReactNode;
  /** What is said aloud. Has to be in the page all the time. */
  region: ReactNode;
}

/** What is shown and said around the rows. */
export function useTableNotice(
  table: DataTableModel<unknown>,
  { words, count, shown, loading, error, onRetry, empty, noMatches }: TableNoticeOptions,
): TableNotice {
  const { state } = table;
  const isFirst = loading && shown === 0;
  const { say, region } = useNews(table, words, count, { isLoading: loading, isFirst });
  const hasError = error !== undefined && error !== null && error !== false;
  const alert = hasError && (
    <Alert variant="error" size="sm" data-slot="data-table-error">
      <AlertDescription>{error}</AlertDescription>
      {onRetry && (
        <AlertActions side="end">
          <LastButton onPress={onRetry}>{words.retry}</LastButton>
        </AlertActions>
      )}
    </Alert>
  );
  if (shown > 0 || loading) {
    return {
      message: undefined,
      region,
      alert: alert && (
        <div data-slot="data-table-notice" className="mb-3">
          {alert}
        </div>
      ),
    };
  }
  if (hasError) {
    return {
      message: (
        <div data-slot="data-table-notice" className="p-3">
          {alert}
        </div>
      ),
      region,
      alert: null,
    };
  }
  const isAsked = state.search.trim() !== "" || state.filters.length > 0;
  const isHidden = isAsked && (table.mode === "server" || table.rows.length > 0);
  const clear = (
    <LastButton
      onPress={() => {
        say();
        table.clearFilters();
      }}
    >
      {words.clear}
    </LastButton>
  );
  return {
    message: isHidden ? (
      <Message action={clear}>{noMatches ?? words.noMatches}</Message>
    ) : (
      <Message>{empty ?? words.empty}</Message>
    ),
    region,
    alert: null,
  };
}
