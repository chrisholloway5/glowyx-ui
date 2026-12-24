"use client";

import { useEffect, useInsertionEffect, useMemo, useState } from "react";
import type { QueryCondition } from "../lib/query-conditions.js";
import {
  type DataColumn,
  type DataTableState,
  defaultTableState,
  filterRows,
  leafColumns,
  pageCountOf,
  pageRows as rowsOfPage,
  searchRows,
  sortRows,
  type TableSnapshot,
} from "../lib/table-model.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

export interface UseDataTableOptions<Row> {
  /** All rows, or in `"server"` mode the page as the server gave it. */
  rows: readonly Row[];
  /** Best written outside the component: columns made in every render make a new model each time. */
  columns: readonly DataColumn<Row>[];
  /** The id of a row, and always the same one. An index is no id: it stays behind when the rows are sorted. */
  getRowId: (row: Row) => string;
  /**
   * `"client"` searches, filters, sorts and pages the rows here. `"server"` draws them as they are, and
   * your server does that from the `state`. Default `"client"`.
   */
  mode?: "client" | "server" | undefined;
  /** In `"server"` mode, how many rows match on all pages. Leave it out while nobody knows. */
  rowCount?: number | undefined;
  /** The slices of the state that you hold yourself. The others are held here. */
  state?: Partial<DataTableState> | undefined;
  /** What the table begins with, and what `reset` goes back to. */
  defaultState?: Partial<DataTableState> | undefined;
  /**
   * Called with the whole next state and the name of the slice that changed: `"several"` for `setState`
   * and `reset`. A new search, filter or sort brings `page: 1` with it.
   */
  onStateChange?:
    | ((next: DataTableState, change: keyof DataTableState | "several") => void)
    | undefined;
  /** Default `"none"`. */
  selectionMode?: "none" | "single" | "multiple" | undefined;
  /** `false` for a row that can't be selected. Default: all can. */
  isRowSelectable?: ((row: Row) => boolean) | undefined;
  /** The language whose order and numbers sorting and searching go by. Default `"en"`. */
  locale?: Intl.LocalesArgument | undefined;
}

/**
 * A table as it is now, and all that can be done with it. A plain object: a new one when something
 * changed, and the same one when nothing did. The functions are always the same ones.
 */
export interface DataTableModel<Row> extends TableSnapshot<Row> {
  mode: "client" | "server";
  selectionMode: "none" | "single" | "multiple";
  /** The rows as they were given. */
  rows: readonly Row[];
  /** How many match, on all pages. `undefined` when only the server knows. */
  rowCount: number | undefined;
  /** At least 1. `undefined` when only the server knows. */
  pageCount: number | undefined;
  /** How much of what can be selected on this page is. */
  pageSelection: "none" | "some" | "all";
  getRowId: (row: Row) => string;
  isRowSelectable: (row: Row) => boolean;
  isSelected: (row: Row) => boolean;

  setSort: (sort: DataTableState["sort"]) => void;
  /**
   * Goes from ascending to descending to unsorted. `add` keeps the other columns it is sorted by.
   * Returns the direction it has now, or `null`.
   */
  toggleSort: (
    column: string,
    options?: { add?: boolean | undefined },
  ) => { column: string; direction: "ascending" | "descending" | null };
  /** Puts one condition in the place of all on that column, or takes them away with `null`. */
  setFilter: (column: string, filter: Pick<QueryCondition, "operator" | "value"> | null) => void;
  setFilters: (filters: DataTableState["filters"]) => void;
  /** Takes the filters and the search away. */
  clearFilters: () => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  /** Goes to the page that has the row which is first now. */
  setPageSize: (pageSize: DataTableState["pageSize"]) => void;
  /** Selects a row or several by their ids, or takes them out. Without `selected` it turns them over. */
  toggleRow: (ids: string | readonly string[], selected?: boolean) => void;
  /** Selects the whole page, or takes it out when all of it is. Returns what it did, to how many rows. */
  togglePage: (selected?: boolean) => { selected: boolean; count: number };
  /** Selects what matches on all pages. Returns how many rows that are, if anybody knows. */
  selectAllMatching: () => { count: number | undefined };
  clearSelection: () => void;
  toggleExpanded: (key: string, expanded?: boolean) => void;
  setHidden: (columns: readonly string[]) => void;
  setOrder: (columns: readonly string[]) => void;
  pin: (column: string, side: "start" | "end" | null) => void;
  /** A pinned row stands first or last on every page, as long as it matches. */
  pinRow: (id: string, side: "top" | "bottom" | null) => void;
  /** In px. `null` gives the column its own width back. */
  setWidth: (column: string, width: number | null) => void;
  /** Sets several slices at once, such as those of a saved view. */
  setState: (state: Partial<DataTableState>) => void;
  /** Goes back to `defaultState`. */
  reset: () => void;
}

// ---- The state.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isList = (value: unknown, fits: (each: unknown) => boolean) =>
  Array.isArray(value) && value.every(fits);
const isText = (value: unknown): value is string => typeof value === "string";
const isTexts = (value: unknown) => isList(value, isText);
const isFlag = (value: unknown) => typeof value === "boolean";
const isWhole = (value: unknown) => Number.isInteger(value) && (value as number) >= 1;

/** What each slice has to look like. An address and an older version of an app hold anything. */
const fits: Record<keyof DataTableState, (value: unknown) => boolean> = {
  sort: (value) =>
    isList(
      value,
      (each) =>
        isRecord(each) &&
        isText(each.column) &&
        (each.direction === "ascending" || each.direction === "descending"),
    ),
  filters: (value) =>
    isList(value, (each) => isRecord(each) && isText(each.field) && isText(each.operator)),
  search: isText,
  page: isWhole,
  pageSize: (value) => value === "all" || isWhole(value),
  selected: isTexts,
  allMatching: isFlag,
  expanded: isTexts,
  hidden: isTexts,
  order: isTexts,
  pinned: isRecord,
  pinnedRows: isRecord,
  widths: (value) => isRecord(value) && Object.values(value).every(Number.isFinite),
};
const slices = Object.keys(fits) as (keyof DataTableState)[];

/** Puts what is given over `under`, slice by slice. One that doesn't fit is as good as none. */
function complete(given: Partial<DataTableState> | undefined, under: DataTableState) {
  const state = { ...under };
  for (const slice of slices) {
    const value: unknown = given?.[slice];
    if (value === undefined || !fits[slice](value)) continue;
    const halves = slice === "pinned" ? ["start", "end"] : ["top", "bottom"];
    const whole = isRecord(value) && slice !== "widths";
    (state as Record<string, unknown>)[slice] = whole
      ? Object.fromEntries(halves.map((half) => [half, isTexts(value[half]) ? value[half] : []]))
      : value;
  }
  return state;
}

/** Whether two values are alike all the way down. The state is JSON, but for a day in a filter. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((each, i) => same(each, b[i]));
  }
  if (!isRecord(a) || !isRecord(b) || a instanceof Date || b instanceof Date) return false;
  // A piece of JSX leads to all that is around it.
  if ("$$typeof" in a) return false;
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((name) => name in b && same(a[name], b[name]))
  );
}

/** The last state, or a new one that shares each slice that is still alike. */
function sharedState(last: DataTableState, next: DataTableState): DataTableState {
  if (slices.every((slice) => same(last[slice], next[slice]))) return last;
  const shared: Record<string, unknown> = { ...next };
  for (const slice of slices) if (same(last[slice], next[slice])) shared[slice] = last[slice];
  return shared as unknown as DataTableState;
}

/** What the page and "all that match" belong to. */
const queryOf = ({ search, filters, sort }: DataTableState) => ({ search, filters, sort });

// ---- Columns and rows.

const sameMembers = <T>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((each, i) => Object.is(each, b[i]));

/** Whether two columns say the same. A function made anew counts as another one: it may read other things. */
function sameColumn(a: object, b: object): boolean {
  const names = Object.keys(a);
  return (
    names.length === Object.keys(b).length &&
    names.every((name) => {
      const [one, other]: unknown[] = [a[name as never], b[name as never]];
      if (name === "columns" && Array.isArray(one) && Array.isArray(other)) {
        return sameColumns(one, other);
      }
      return name === "sortLabels" || name === "filter" ? same(one, other) : Object.is(one, other);
    })
  );
}
const sameColumns = (a: readonly object[], b: readonly object[]): boolean =>
  a.length === b.length &&
  a.every((column, i) => column === b[i] || sameColumn(column, b[i] as object));

/** The columns that are drawn: those pinned to the start, the others as people arranged them, those pinned to the end. */
function arrange<Row>(
  columns: readonly DataColumn<Row>[],
  { hidden, order, pinned }: DataTableState,
): readonly DataColumn<Row>[] {
  const leaves = leafColumns(columns);
  const find = (id: string) => leaves.filter((column) => column.id === id).slice(0, 1);
  const arranged = [...new Set(order)].flatMap(find);
  leaves.forEach((column, i) => {
    if (arranged.includes(column)) return;
    // A column that came later stands behind the one that it follows by itself.
    const before = leaves[i - 1];
    arranged.splice(before ? arranged.indexOf(before) + 1 : 0, 0, column);
  });
  const start = [...new Set(pinned.start)].flatMap(find);
  const end = [...new Set(pinned.end)].flatMap(find).filter((column) => !start.includes(column));
  const middle = arranged.filter((column) => !start.includes(column) && !end.includes(column));
  return [...start, ...middle, ...end].filter(
    ({ id, hideable }) => hideable === false || !hidden.includes(id),
  );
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

/** Gives the value of the last render back while the new one is alike. */
function useKept<T>(value: T, keep: (last: T, next: T) => T): T {
  // Not a state of its own: rows and columns that are written anew in every render would never settle.
  const [last] = useState(() => memory(value));
  const kept = keep(last.read(), value);
  // Not while rendering, which may be thrown away.
  useInsertionEffect(() => last.hold(kept));
  return kept;
}

// ---- The functions.

/** What the functions need to know of the last render. */
interface Now<Row> {
  options: UseDataTableOptions<Row>;
  /** With the page that was asked for, which may be past the end while the rows are on their way. */
  state: DataTableState;
  start: DataTableState;
  /** The page that is shown. */
  page: number;
  pageCount: number | undefined;
  rowCount: number | undefined;
  /** The ids of what can be selected, on this page and of all that match here. */
  pageIds: readonly string[];
  matchingIds: readonly string[];
  isLocked: (id: string) => boolean;
  /** What was asked for since then. A second change in one event builds on the first. */
  asked: DataTableState | null;
}

interface Own {
  state: DataTableState;
  /** The search, the filters and the sort that the page in `state` belongs to. */
  query: ReturnType<typeof queryOf>;
}

type Setters<Row> = Pick<
  DataTableModel<Row>,
  | "setSort"
  | "toggleSort"
  | "setFilter"
  | "setFilters"
  | "clearFilters"
  | "setSearch"
  | "setPage"
  | "setPageSize"
  | "toggleRow"
  | "togglePage"
  | "selectAllMatching"
  | "clearSelection"
  | "toggleExpanded"
  | "setHidden"
  | "setOrder"
  | "pin"
  | "pinRow"
  | "setWidth"
  | "setState"
  | "reset"
>;

const without = (list: readonly string[], id: string) => list.filter((each) => each !== id);

function createSetters<Row>(setOwn: (change: (own: Own) => Own) => void) {
  // Nobody can press anything before the first render has told.
  let latest = null as unknown as Now<Row>;
  const now = () => latest.asked ?? latest.state;

  function change(name: keyof DataTableState | "several", patch: Partial<DataTableState>) {
    const last = now();
    const changed = { ...patch };
    const differs = (slice: keyof DataTableState) =>
      patch[slice] !== undefined && !same(patch[slice], last[slice]);
    if (!slices.some(differs)) return;
    if (differs("search") || differs("filters") || differs("sort")) changed.page ??= 1;
    if ((differs("search") || differs("filters")) && last.allMatching) {
      // "All that match" would now mean others. Those that are known by their ids stay.
      changed.allMatching ??= false;
      changed.selected ??= last.selected;
    }
    const next = { ...last, ...changed };
    latest.asked = next;
    setOwn((own) => ({ state: { ...own.state, ...changed }, query: queryOf(next) }));
    latest.options.onStateChange?.(next, name);
  }

  function select(selected: readonly string[]) {
    change("selected", { selected, allMatching: false });
  }

  /** The ids that are selected, spelled out as far as they are known here. */
  function selectedNow(): readonly string[] {
    const { allMatching, selected } = now();
    // A server's other pages can't be named: what is left are the rows people see.
    if (!allMatching) return selected;
    const { pageIds, matchingIds, options } = latest;
    return options.mode === "server" ? pageIds : [...new Set([...selected, ...matchingIds])];
  }

  function toggleRow(ids: string | readonly string[], selected?: boolean) {
    const { options, isLocked } = latest;
    const { selectionMode = "none" } = options;
    if (selectionMode === "none") return;
    const list = (typeof ids === "string" ? [ids] : ids).filter((id) => !isLocked(id));
    if (list.length === 0) return;
    const before = selectedNow();
    const add = selected ?? !list.every((id) => before.includes(id));
    if (selectionMode === "single") {
      const only = add ? list.slice(0, 1) : before.filter((id) => !list.includes(id));
      return select(only);
    }
    const others = new Set(before);
    for (const id of list) {
      if (add) others.add(id);
      else others.delete(id);
    }
    select([...others]);
  }

  const setters: Setters<Row> = {
    setSort: (sort) => change("sort", { sort }),
    toggleSort(column, { add = false } = {}) {
      const { sort } = now();
      const current = sort.find((each) => each.column === column)?.direction;
      const direction = !current ? "ascending" : current === "ascending" ? "descending" : null;
      const next = direction ? [{ column, direction } as const] : [];
      if (!add) change("sort", { sort: next });
      else if (!current) change("sort", { sort: [...sort, ...next] });
      else {
        // In its place, so that it counts for as much as before.
        change("sort", { sort: sort.flatMap((each) => (each.column === column ? next : [each])) });
      }
      return { column, direction };
    },
    setFilter(column, filter) {
      const { filters } = now();
      const at = filters.findIndex(({ field }) => field === column);
      const others = filters.filter(({ field }) => field !== column);
      if (filter) {
        const { operator, value } = filter;
        const id = filters[at]?.id ?? column;
        others.splice(at < 0 ? others.length : at, 0, { id, field: column, operator, value });
      }
      change("filters", { filters: others });
    },
    setFilters: (filters) => change("filters", { filters }),
    clearFilters() {
      const { filters } = now();
      change(filters.length > 0 ? "filters" : "search", { filters: [], search: "" });
    },
    setSearch: (search) => change("search", { search }),
    setPage(page) {
      // After another change in the same event there may be more pages than before. The next render knows.
      const last = (!latest.asked && latest.pageCount) || Number.POSITIVE_INFINITY;
      change("page", { page: Math.min(Math.max(1, Math.floor(page) || 1), last) });
    },
    setPageSize(pageSize) {
      const { pageSize: before } = now();
      const page = latest.asked?.page ?? latest.page;
      const first = before === "all" ? 0 : (page - 1) * before;
      const next = pageSize === "all" || !(pageSize >= 1) ? 1 : Math.floor(first / pageSize) + 1;
      change("pageSize", { pageSize, page: next });
    },
    toggleRow,
    togglePage(selected) {
      const { pageIds, options } = latest;
      const before = new Set(selectedNow());
      const add = selected ?? !pageIds.every((id) => before.has(id));
      const count = pageIds.filter((id) => before.has(id) !== add).length;
      if (options.selectionMode !== "multiple") return { selected: add, count: 0 };
      if (count > 0) toggleRow(pageIds, add);
      return { selected: add, count };
    },
    selectAllMatching() {
      const { options, matchingIds, rowCount } = latest;
      if (options.selectionMode !== "multiple") return { count: 0 };
      const onServer = options.mode === "server";
      // A server gets the filters and no list of ids, which would only be those of the pages one has seen.
      change("allMatching", {
        allMatching: true,
        selected: onServer ? [] : [...new Set([...selectedNow(), ...matchingIds])],
      });
      return { count: onServer ? rowCount : matchingIds.length };
    },
    clearSelection: () => select([]),
    toggleExpanded(key, expanded) {
      const { expanded: open } = now();
      const isOpen = open.includes(key);
      if ((expanded ?? !isOpen) === isOpen) return;
      change("expanded", { expanded: isOpen ? without(open, key) : [...open, key] });
    },
    setHidden: (hidden) => change("hidden", { hidden }),
    setOrder: (order) => change("order", { order }),
    pin(column, side) {
      const { start, end } = now().pinned;
      if (side && (side === "start" ? start : end).includes(column)) return;
      const pinned = { start: without(start, column), end: without(end, column) };
      if (side) pinned[side].push(column);
      change("pinned", { pinned });
    },
    pinRow(id, side) {
      const { top, bottom } = now().pinnedRows;
      if (side && (side === "top" ? top : bottom).includes(id)) return;
      const pinnedRows = { top: without(top, id), bottom: without(bottom, id) };
      if (side) pinnedRows[side].push(id);
      change("pinnedRows", { pinnedRows });
    },
    setWidth(column, width) {
      if (width !== null && !Number.isFinite(width)) return;
      const others = Object.entries(now().widths).filter(([id]) => id !== column);
      const own = width === null ? [] : [[column, width] as const];
      change("widths", { widths: Object.fromEntries([...others, ...own]) });
    },
    setState(state) {
      const next = complete(state, now());
      const given = slices.filter((slice) => state[slice] !== undefined);
      change("several", Object.fromEntries(given.map((slice) => [slice, next[slice]])));
    },
    reset: () => change("several", latest.start),
  };
  return {
    setters,
    tell(now: Now<Row>) {
      latest = now;
    },
  };
}

/** Said once for each id, and not in every render. */
const warned = new Set<string>();

/**
 * Holds what people do to a table: its sort, search, filters, page, selection and columns. Works out from
 * it which rows and columns are to be drawn. It draws nothing itself: Data Table does, or a `Table` of
 * your own.
 */
export function useDataTable<Row>(options: UseDataTableOptions<Row>): DataTableModel<Row> {
  const { mode = "client", selectionMode = "none", isRowSelectable } = options;
  // The ids go with the rows and not with the function, which most people write anew in every render.
  const { rows, getRowId } = useKept(
    { rows: options.rows, getRowId: options.getRowId },
    (last, next) => (sameMembers(last.rows, next.rows) ? last : next),
  );
  const columns = useKept(options.columns, (last, next) => (sameColumns(last, next) ? last : next));

  const [start] = useState(() => complete(options.defaultState, defaultTableState));
  const [own, setOwn] = useState<Own>(() => ({
    state: start,
    query: queryOf(complete(options.state, start)),
  }));
  const wanted = useKept(complete(options.state, own.state), sharedState);

  // An owner who holds the search, the filters or the sort may change them without us. The page we hold
  // belonged to the old ones.
  const query = queryOf(wanted);
  if (!same(own.query, query)) {
    const ended = same([own.query.search, own.query.filters], [query.search, query.filters]);
    setOwn({
      query,
      state: { ...own.state, page: 1, allMatching: ended && own.state.allMatching },
    });
  }

  const { byId, idOf } = useMemo(() => {
    const ids = new Map(rows.map((row) => [row, String(getRowId(row))]));
    return {
      byId: new Map([...ids].map(([row, id]) => [id, row])),
      idOf: (row: Row) => ids.get(row) ?? String(getRowId(row)),
    };
  }, [rows, getRowId]);

  useEffect(() => {
    if (byId.size === rows.length || !inDevelopment()) return;
    const seen = new Set<string>();
    const twice = rows.map(idOf).find((id) => seen.size === seen.add(id).size);
    if (twice === undefined || warned.has(twice)) return;
    warned.add(twice);
    console.warn(
      `useDataTable: two rows have the id "${twice}", so what is done to one is done to both. Return something from getRowId that no other row has.`,
    );
  }, [byId, rows, idOf]);

  // Asked in every render: what may be selected can depend on more than the row.
  const lockedIds = useKept<readonly string[]>(
    isRowSelectable && selectionMode !== "none"
      ? rows.filter((row) => !isRowSelectable(row)).map(idOf)
      : [],
    (last, next) => (sameMembers(last, next) ? last : next),
  );

  const { search, filters, sort, pageSize, pinnedRows, allMatching } = wanted;
  const onServer = mode === "server";
  // By its text: a list of languages is often written anew, and an Intl.Locale has no members to compare.
  const locale = useKept(options.locale, (last, next) =>
    String(last) === String(next) ? last : next,
  );
  const found = useMemo(
    () =>
      onServer ? rows : searchRows(filterRows(rows, columns, filters), columns, search, { locale }),
    [onServer, rows, columns, filters, search, locale],
  );
  const matchingRows = useMemo(
    () => (onServer ? found : sortRows(found, columns, sort, { locale })),
    [onServer, found, columns, sort, locale],
  );

  const pages = useMemo(() => {
    const matching = new Set(matchingRows);
    const held = (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const row = byId.get(id) as Row;
        return matching.has(row) ? [row] : [];
      });
    const top = held(pinnedRows.top);
    const bottom = held(pinnedRows.bottom.filter((id) => !pinnedRows.top.includes(id)));
    const pinned = new Set([...top, ...bottom]);
    const others = pinned.size ? matchingRows.filter((row) => !pinned.has(row)) : matchingRows;
    return { top, bottom, others };
  }, [matchingRows, byId, pinnedRows]);

  const rowCount = onServer ? options.rowCount : matchingRows.length;
  const paged = onServer ? rowCount : pages.others.length;
  const pageCount = paged === undefined ? undefined : pageCountOf(paged, pageSize);
  const page = Math.min(wanted.page, pageCount ?? wanted.page);
  const pageRows = useMemo(() => {
    const { top, bottom, others } = pages;
    return [...top, ...(onServer ? others : rowsOfPage(others, { page, pageSize })), ...bottom];
  }, [pages, onServer, page, pageSize]);

  const { pageIds, matchingIds, isLocked } = useMemo(() => {
    const locked = new Set(lockedIds);
    const free = (some: readonly Row[]) => some.map(idOf).filter((id) => !locked.has(id));
    return {
      pageIds: free(pageRows),
      matchingIds: selectionMode === "none" ? [] : free(matchingRows),
      isLocked: (id: string) => locked.has(id),
    };
  }, [lockedIds, pageRows, matchingRows, idOf, selectionMode]);

  const selected = useMemo(() => {
    // A server's rows on other pages aren't here, and still selected.
    if (onServer) return wanted.selected;
    const there = wanted.selected.filter((id) => byId.has(id));
    if (allMatching) return [...new Set([...there, ...matchingIds])];
    return there.length === wanted.selected.length ? wanted.selected : there;
  }, [onServer, wanted.selected, byId, allMatching, matchingIds]);

  // With the page that is shown, and without the ids of rows that have gone.
  const state = useKept({ ...wanted, page, selected }, sharedState);
  const visibleColumns = useMemo(() => arrange(columns, state), [columns, state]);
  const kept = useKept(visibleColumns, (last, next) => (sameMembers(last, next) ? last : next));

  const [{ setters, tell }] = useState(() => createSetters<Row>(setOwn));
  const current: Now<Row> = {
    options,
    state: { ...state, page: wanted.page },
    start,
    page,
    pageCount,
    rowCount,
    pageIds,
    matchingIds,
    isLocked,
    asked: null,
  };
  // With this render the owner has answered, so what was asked for is over.
  useInsertionEffect(() => tell(current));

  return useMemo(() => {
    const chosen = new Set(state.selected);
    const has = (id: string) => chosen.has(id) || (allMatching && !isLocked(id));
    const count = pageIds.filter(has).length;
    return {
      mode,
      selectionMode,
      rows,
      columns,
      state,
      visibleColumns: kept,
      matchingRows,
      pageRows,
      rowCount,
      pageCount,
      pageSelection: count === 0 ? "none" : count === pageIds.length ? "all" : "some",
      getRowId: idOf,
      isRowSelectable: (row) => selectionMode !== "none" && !isLocked(idOf(row)),
      isSelected: (row) => has(idOf(row)),
      ...setters,
    };
  }, [
    mode,
    selectionMode,
    rows,
    columns,
    state,
    kept,
    matchingRows,
    pageRows,
    rowCount,
    pageCount,
    pageIds,
    allMatching,
    idOf,
    isLocked,
    setters,
  ]);
}
