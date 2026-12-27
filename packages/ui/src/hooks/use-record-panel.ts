"use client";

import {
  type MouseEvent,
  useEffect,
  useId,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { recordPosition, recordStep, stepRows } from "../lib/record-steps.js";
import { tabbableIn } from "../lib/tabbable.js";
import type { TableFeature } from "../lib/table-model.js";
import { useControllableState } from "./use-controllable-state.js";
import type { DataTableModel } from "./use-data-table.js";
import { useStableCallback } from "./use-stable-callback.js";

/** Why another record was opened, or none, and the event behind it, if there was one. */
export interface RecordPanelChangeDetails {
  reason:
    | "row-press"
    | "next-press"
    | "previous-press"
    | "close-press"
    | "escape-key"
    | "outside-press"
    | "swipe"
    | "history"
    | "record-deleted"
    | "imperative-action";
  event: Event | undefined;
}

export interface UseRecordPanelOptions<Row> {
  /** What `useDataTable` gives. */
  table: DataTableModel<Row>;
  /** The id of the record that is open, `null` for none. Use with `onValueChange` to control it. */
  value?: string | null | undefined;
  /** The record that is open at first, such as the one that the address names. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called with the id of another record, or `null`, with the reason and the event. */
  onValueChange?: ((id: string | null, details: RecordPanelChangeDetails) => void) | undefined;
  /**
   * Fetches the whole record when its row holds only a part of it. Return nothing for one that doesn't
   * exist. The signal is aborted when somebody goes on to another record.
   */
  load?:
    | ((id: string, context: { signal: AbortSignal }) => Promise<Row | null | undefined>)
    | undefined;
  /**
   * The address of a record, and with `null` that of the list. It is then in the address bar, each row is
   * a link to it, and the browser's Back closes the panel.
   */
  href?: ((id: string | null) => string) | undefined;
  /**
   * Asked before another record takes the place of the open one, or none. `false` keeps it, for changes
   * that aren't saved. It may ask people first and answer later.
   */
  canLeave?: ((details: RecordPanelChangeDetails) => boolean | Promise<boolean>) | undefined;
}

/** Which record is open beside a table, and how to go on from it. */
export interface RecordPanelModel<Row> {
  /** The id of the record that is open, or `null`. */
  value: string | null;
  /** The record as far as it is known: all of it, or its row until `load` has answered. */
  record: Row | undefined;
  /**
   * What stands in the panel: the open record, or the one before it while this one loads. `undefined`
   * while there is neither.
   */
  shown: { id: string; record: Row } | undefined;
  /** `"not-found"`: no row has this id, or `load` gave nothing for it. */
  status: "closed" | "loading" | "ready" | "error" | "not-found";
  /** What `load` failed with. */
  error: unknown;
  /** `false` when a filter, a search or another page of a server has taken its row out of the table. */
  isInList: boolean;
  /** Its place in the list, from 1. `undefined` when it isn't in it. */
  position: number | undefined;
  /** How many records the list has, if anybody knows. */
  count: number | undefined;
  canPrevious: boolean;
  canNext: boolean;
  /** Opens the record before this one, and turns the page of the table for it. */
  previous: (event?: Event) => void;
  next: (event?: Event) => void;
  open: (id: string, details?: RecordPanelChangeDetails) => void;
  close: (details?: RecordPanelChangeDetails) => void;
  /** Calls `load` once more, such as after a change. What is there stays until the answer. */
  reload: () => void;
  /** For the table's `features`: a press on a row opens it, and the open one is marked. */
  feature: TableFeature<Row, DataTableModel<Row>>;
  /** What names the record in the table, or the row that took its place: there the focus goes back to. */
  findRow: () => HTMLElement | null;
  /** How the record was opened that is there now. A new object each time. */
  arrival: RecordPanelChangeDetails | null;
}

/** Holds a value from one render to the next, which a render may read. */
function memory<T>(value: T) {
  let held = value;
  return {
    read: () => held,
    hold(next: T) {
      held = next;
    },
  };
}

// ---- The address.

const MARK = "glowyxRecordPanel";

/** What stands in the history's entry for an open record. */
function markOf(state: unknown): string | null {
  const id = (state as Record<string, unknown> | null)?.[MARK];
  return typeof id === "string" ? id : null;
}

/** Whether the browser is still on that page, and has only gone to another place on it. */
function isSamePage(address: string): boolean {
  const { hash, pathname, search } = new URL(address, location.href);
  return hash === "" && pathname + search === location.pathname + location.search;
}

/** What the page has set for going back to a place, while an entry of the list has something else. */
let restoration: ScrollRestoration | undefined;
/** Whether the list has its setting for a moment longer. */
let isResting = false;
/** After so long, in ms, a browser that goes back has scrolled, if it was to. */
const SETTLED = 300;

/**
 * Adds an entry for a record, and tells the browser not to scroll when it goes back to the one before. The
 * list has been there all the time, and would jump to where it was when the record was opened.
 */
function addEntry(state: unknown, address: string) {
  const own = (isResting && restoration) || history.scrollRestoration;
  restoration = own;
  history.scrollRestoration = "manual";
  history.pushState(state, "", address);
  // Put back in the middle of a way back, it has to wait as the list does: WebKit scrolls afterwards, to the
  // place of the entry that is there by then, and a new one stands at the top.
  if (!isResting) history.scrollRestoration = own;
}

/** Back at the list: from another page the browser is to find its place there as ever. */
function letScroll() {
  if (restoration === undefined) return;
  isResting = true;
  setTimeout(() => {
    isResting = false;
    history.scrollRestoration = restoration as ScrollRestoration;
  }, SETTLED);
}

/**
 * Keeps the address in step with the open record. Opening one adds an entry to the browser's history, so
 * that Back closes it. Going on to the next one doesn't, or Back would walk through them all.
 */
function useRecordAddress(
  value: string | null,
  href: ((id: string | null) => string) | undefined,
  /** `restore` puts the address back, for when the record stays all the same. */
  onHistory: (id: string | null, event: PopStateEvent, restore: () => void) => void,
) {
  const enabled = href !== undefined;
  const addressOf = useStableCallback((id: string | null) => href?.(id) ?? "");
  const goTo = useStableCallback(onHistory);
  /** What the address says, and whether the entry before ours is the list. */
  const said = useRef<{ id: string | null; isOurs: boolean } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const last = said.current;
    if (last && last.id === value) return;
    const state: unknown = { ...history.state, [MARK]: value ?? undefined };
    said.current = { id: value, isOurs: Boolean(last && (last.isOurs || last.id === null)) };
    if (!last) {
      // It has come with this address, which is right as it is.
      if (value !== null) history.replaceState(state, "");
    } else if (value !== null && last.id === null) {
      addEntry(state, addressOf(value));
    } else if (value === null && last.isOurs && markOf(history.state) !== null) {
      history.back();
    } else history.replaceState(state, "", addressOf(value));
  }, [enabled, value, addressOf]);

  const restore = useStableCallback(() => {
    if (value === null) return;
    addEntry({ ...history.state, [MARK]: value }, addressOf(value));
    said.current = { id: value, isOurs: true };
  });

  useEffect(() => {
    if (!enabled) return;
    const onPop = (event: PopStateEvent) => {
      const id = markOf(event.state);
      const last = said.current;
      if (last && id === null) letScroll();
      if (!last || last.id === id) return;
      // A link to a place within the record: it is still open.
      if (id === null && last.id !== null && isSamePage(addressOf(last.id))) return;
      said.current = { id, isOurs: id !== null };
      goTo(id, event, restore);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [enabled, addressOf, goTo, restore]);
}

// ---- The model.

/** What is known of the open record from the last render that had its row. */
interface Seen<Row> {
  id: string;
  row: Row;
  /** Its place among `stepRows`, and on which page that was. */
  index: number;
  page: number;
  /** Its place among the rows of the page. */
  at: number;
  /** All rows as they were. */
  rows: readonly Row[];
}

interface Loaded<Row> {
  id: string;
  record: Row | undefined;
  status: "ready" | "error" | "not-found";
  error: unknown;
}

/** Whoever goes on faster than this, in ms, doesn't look at the record: only the last one is fetched. */
const QUICK = 200;

/** Fetches the open record. Only the answer for the one that is open counts. */
function useLoadedRecord<Row>(
  value: string | null,
  load: UseRecordPanelOptions<Row>["load"],
): { loaded: Loaded<Row> | null; reload: () => void } {
  const [loaded, setLoaded] = useState<Loaded<Row> | null>(null);
  const [attempt, setAttempt] = useState(0);
  const enabled = load !== undefined;
  const run = useStableCallback(async (id: string, signal: AbortSignal) => load?.(id, { signal }));
  // What is opened next must not come up with this one in it.
  if (value === null && loaded) setLoaded(null);

  const asked = useRef({ id: null as string | null, at: Number.NEGATIVE_INFINITY, wait: 0 });
  // biome-ignore lint/correctness/useExhaustiveDependencies: another attempt is what fetches it again
  useEffect(() => {
    if (value === null || !enabled) return;
    if (asked.current.id !== value) {
      const now = performance.now();
      asked.current = { id: value, at: now, wait: now - asked.current.at < QUICK ? QUICK : 0 };
    }
    const control = new AbortController();
    const { signal } = control;
    const timer = setTimeout(() => {
      run(value, signal).then(
        (record) => {
          if (signal.aborted) return;
          const isThere = record !== null && record !== undefined;
          setLoaded({
            id: value,
            record: isThere ? record : undefined,
            status: isThere ? "ready" : "not-found",
            error: undefined,
          });
        },
        (error: unknown) => {
          if (signal.aborted) return;
          setLoaded((last) => ({
            id: value,
            // One that was only fetched again is still there.
            record: last?.id === value ? last.record : undefined,
            status: "error",
            error,
          }));
        },
      );
    }, asked.current.wait);
    return () => {
      clearTimeout(timer);
      control.abort();
    };
  }, [value, enabled, attempt, run]);
  return {
    loaded,
    reload: () => {
      setLoaded((last) => (last?.record === undefined ? null : last));
      setAttempt((last) => last + 1);
    },
  };
}

/** The open row. Marked as important, or the table's own fill under a pointer would win. */
const openRow =
  "bg-(--glowyx-table-fill)! [--glowyx-table-fill:--theme(--color-primary/12%)]! forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]";
/** What names a row in a DataTable, or a card in DataTableCards, and opens it. */
const nameOfRow = "[data-slot=data-table-row-button],[data-slot=link-overlay]";

/**
 * Holds which record of a table is open beside it. Put its `feature` into the table's `features`, and
 * the whole into a RecordPanel. It knows what comes before and after the record, over the ends of the
 * pages too.
 */
export function useRecordPanel<Row>(options: UseRecordPanelOptions<Row>): RecordPanelModel<Row> {
  const { table, load, href, canLeave } = options;
  const { mode, rows, pageRows, getRowId, setPage } = table;
  const { page } = table.state;
  const uid = useId();
  const [value, setValue] = useControllableState<string | null, [RecordPanelChangeDetails]>({
    value: options.value,
    defaultValue: options.defaultValue ?? null,
    onValueChange: options.onValueChange,
  });
  const { loaded, reload } = useLoadedRecord(value, load);

  // ---- Where it is in the list.

  const [known] = useState(() => memory<Seen<Row> | null>(null));
  const before = known.read()?.id === value ? known.read() : null;
  // A server that hasn't answered yet: these are still the rows of the page before.
  const rowsPage = mode === "server" && before?.rows === rows ? before.page : page;
  const listed = { ...table, state: { ...table.state, page: rowsPage } };
  const list = useMemo(() => stepRows(table), [table]);
  const isOpenRow = (row: Row) => getRowId(row) === value;
  const row = value === null ? undefined : rows.find(isOpenRow);
  const index = row === undefined ? -1 : list.indexOf(row);
  const isThere = row !== undefined && index >= 0;
  const at = isThere ? pageRows.indexOf(row) : (before?.at ?? 0);
  // Another page of a server has rows of its own, and the place on the last one says nothing.
  const gap = mode === "server" && before?.page !== rowsPage ? 0 : (before?.index ?? 0);
  const place = { index: isThere ? index : gap, page: rowsPage, at };
  const seen: Seen<Row> | null =
    value === null || row === undefined ? before : { id: value, row, ...place, rows };
  useInsertionEffect(() => {
    if (seen) known.hold(seen);
  });

  // ---- Going on.

  const [arrival, setArrival] = useState<RecordPanelChangeDetails | null>(null);
  /** The page of a server that is on its way, and which of its rows is wanted. */
  const [turning, setTurning] = useState<{
    page: number;
    /** The page before, which stays for a moment where a router turns them. `null` once it has gone. */
    from: number | null;
    by: 1 | -1;
    rows: readonly Row[];
    details: RecordPanelChangeDetails;
  } | null>(null);
  if (turning && turning.page === page && turning.from !== null) {
    setTurning({ ...turning, from: null });
  } else if (turning && turning.page !== page && turning.from !== page) {
    // Somebody has gone to another page meanwhile: this one opens nothing any more when it comes.
    setTurning(null);
  }
  const commit = useStableCallback((id: string | null, details: RecordPanelChangeDetails) => {
    setTurning(null);
    setArrival(details);
    setValue(id, details);
  });

  const isAsking = useRef(false);
  /** Asks whether the open record may be left, and then goes on. */
  const leave = useStableCallback(
    (details: RecordPanelChangeDetails, go: () => void, stay?: () => void) => {
      if (isAsking.current) return stay?.();
      if (value === null || !canLeave) return go();
      const answer = canLeave(details);
      if (answer === true) return go();
      // As long as people are asked, the record is still there, and so is its address: Back once more
      // would lead away from the page.
      stay?.();
      if (answer === false) return;
      isAsking.current = true;
      void answer
        .finally(() => {
          isAsking.current = false;
        })
        .then((may) => {
          if (may) go();
        });
    },
  );
  useRecordAddress(value, href, (id, event, restore) => {
    const details = { reason: "history", event } as const;
    leave(details, () => commit(id, details), restore);
  });

  const go = useStableCallback((id: string | null, details: RecordPanelChangeDetails) => {
    // Pressed once more, the open one gets the focus.
    if (id === value) return id === null ? undefined : setArrival(details);
    leave(details, () => commit(id, details));
  });
  const isTurning = turning !== null && turning.page === page;
  const stepBy = (by: 1 | -1) =>
    value === null || isTurning
      ? undefined
      : recordStep(listed, list, { index: place.index, isGap: !isThere }, by);
  const goBy = useStableCallback((by: 1 | -1, event: Event | undefined) => {
    const step = stepBy(by);
    if (!step) return;
    const details = { reason: by === 1 ? "next-press" : "previous-press", event } as const;
    leave(details, () => {
      if (step.page !== undefined) setPage(step.page);
      if ("row" in step) commit(getRowId(step.row), details);
      else setTurning({ page: step.page, from: page, by, rows, details });
    });
  });
  useEffect(() => {
    if (!turning || turning.page !== page || turning.rows === rows) return;
    const next = turning.by === 1 ? pageRows[0] : pageRows.at(-1);
    // eslint-disable-next-line -- the server's answer is there, and has no rows
    if (next === undefined) setTurning(null);
    else commit(getRowId(next), turning.details);
  }, [turning, page, rows, pageRows, getRowId, commit]);

  // A server has only told us of a page, so there a row that goes may be on another one. And a list that
  // is empty all of a sudden is one that is fetched again, unless this was the only row.
  const isDeleted =
    mode === "client" &&
    before !== null &&
    row === undefined &&
    (rows.length > 0 || before.rows.length === 1);
  useEffect(() => {
    if (isDeleted) go(null, { reason: "record-deleted", event: undefined });
  }, [isDeleted, go]);

  // ---- What the table does with it.

  const openFrom = useStableCallback((id: string, event: Event) =>
    go(id, { reason: "row-press", event }),
  );
  const mark = `${uid}/`;
  const feature = useMemo<TableFeature<Row, DataTableModel<Row>>>(
    () => ({
      id: "record-panel",
      rowProps: ({ id }) => {
        if (id === undefined) return undefined;
        const attributes = {
          "data-record-panel": mark + id,
          "aria-current": id === value ? ("true" as const) : undefined,
          className: id === value ? openRow : undefined,
        };
        if (!href) return attributes;
        return {
          ...attributes,
          onClick: (event: MouseEvent<HTMLTableRowElement>) => {
            const link = (event.target as Element).closest(nameOfRow);
            if (
              event.defaultPrevented ||
              link?.closest("[data-record-panel]") !== event.currentTarget
            )
              return;
            // With one of these keys it opens a tab, where the address shows the record.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openFrom(id, event.nativeEvent);
          },
        };
      },
      ...(href
        ? { rowHref: (row: Row) => href(getRowId(row)) }
        : {
            rowAction: (row: Row, event: MouseEvent<HTMLElement>) =>
              openFrom(getRowId(row), event.nativeEvent),
          }),
    }),
    [mark, value, href, getRowId, openFrom],
  );

  const findRow = useStableCallback(() => {
    const drawn = [...document.querySelectorAll<HTMLElement>("[data-record-panel]")].filter(
      (each) => each.dataset.recordPanel?.startsWith(mark),
    );
    const last = known.read();
    const same = drawn.find((each) => each.dataset.recordPanel === mark + last?.id);
    const next = same ?? drawn[Math.min(Math.max(0, last?.at ?? 0), drawn.length - 1)];
    return next?.querySelector<HTMLElement>(nameOfRow) ?? (next && tabbableIn(next)[0]) ?? null;
  });

  // ---- What is known of it.

  const own = load ? (loaded?.id === value ? loaded.record : undefined) : seen?.row;
  let status: RecordPanelModel<Row>["status"] = "closed";
  if (value !== null) {
    if (load) status = loaded?.id === value ? loaded.status : "loading";
    else if (seen) status = "ready";
    else status = rows.length > 0 ? "not-found" : "loading";
  }
  if (isTurning) status = "loading";
  const kept = own === undefined && status === "loading" ? loaded : null;
  const shownId = own === undefined ? kept?.id : value;
  const shownRecord = own ?? kept?.record;

  return {
    value,
    record: own ?? seen?.row,
    shown:
      shownRecord === undefined || shownId === null || shownId === undefined
        ? undefined
        : { id: shownId, record: shownRecord },
    status,
    error: status === "error" ? loaded?.error : undefined,
    // While the rows are fetched nobody knows.
    isInList: isThere || isTurning || rows.length === 0,
    position: isThere ? recordPosition(listed, index) : undefined,
    count: mode === "server" ? table.rowCount : list.length,
    canPrevious: stepBy(-1) !== undefined,
    canNext: stepBy(1) !== undefined,
    previous: useStableCallback((event?: Event) => goBy(-1, event)),
    next: useStableCallback((event?: Event) => goBy(1, event)),
    open: useStableCallback((id: string, details?: RecordPanelChangeDetails) =>
      go(id, details ?? { reason: "imperative-action", event: undefined }),
    ),
    close: useStableCallback((details?: RecordPanelChangeDetails) =>
      go(null, details ?? { reason: "imperative-action", event: undefined }),
    ),
    reload: useStableCallback(reload),
    feature,
    findRow,
    arrival,
  };
}
