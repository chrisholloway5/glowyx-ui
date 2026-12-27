"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * A pick of a few values, or a range of numbers. Plain data, so it can be kept in an address or in
 * storage and given back to the hook later.
 */
export type CrossFilter =
  | { in: readonly (string | number)[] }
  | { from?: number | undefined; to?: number | undefined };

/** The filters by dimension name. A name that has no dimension is kept and ignored. */
export type CrossFilters = Record<string, CrossFilter>;

export interface CrossFilterDimension<Row> {
  /** The value of one row for this dimension, or undefined when the row has none. */
  value: (row: Row) => string | number | null | undefined;
}

/** One entry per dimension, by the name the charts use. */
export type CrossFilterDimensions<Row> = Record<string, CrossFilterDimension<Row>>;

export interface UseCrossFilterOptions {
  /** The filters, when the owner holds them. undefined leaves them to the hook. Default: none. */
  filters?: CrossFilters | undefined;
  /** What the hook begins with when it holds the filters itself. Default: no filters. */
  defaultFilters?: CrossFilters | undefined;
  /** Called in the event that asks for another set of filters, controlled or not. */
  onFiltersChange?: ((filters: CrossFilters) => void) | undefined;
}

export interface UseCrossFilterResult<Row> {
  /** The rows that pass every filter. A table takes these. */
  rows: Row[];
  /** The rows that pass every filter but its own. A chart of that dimension takes these. */
  rowsFor: (name: string) => Row[];
  /** The filters now in force, by name. */
  filters: CrossFilters;
  /** Sets one filter, or removes it with null, an empty list or a range without any end. */
  setFilter: (name: string, filter: CrossFilter | null) => void;
  /** Removes every filter. */
  clear: () => void;
  /** How many rows pass every filter. */
  count: number;
  /** How many rows there are altogether. */
  total: number;
}

interface Cache<Row> {
  rows: Row[];
  dimensions: CrossFilterDimensions<Row>;
  filters: CrossFilters;
  all: Row[] | undefined;
  per: Map<string, Row[]>;
}

function normalise(filter: CrossFilter | null | undefined): CrossFilter | null {
  if (!filter) return null;
  if ("in" in filter) return filter.in.length === 0 ? null : { in: filter.in };
  const { from, to } = filter;
  if (from === undefined && to === undefined) return null;
  if (from === undefined) return { to };
  if (to === undefined) return { from };
  return { from, to };
}

/** An empty list and a range without any end both mean "no filter", so they are left out. */
function clean(filters: CrossFilters | undefined): CrossFilters {
  const next: CrossFilters = {};
  if (!filters) return next;
  for (const name of Object.keys(filters)) {
    const value = normalise(filters[name]);
    if (value) next[name] = value;
  }
  return next;
}

function same(a: CrossFilter | undefined, b: CrossFilter | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  if ("in" in a) {
    if (!("in" in b) || a.in.length !== b.in.length) return false;
    return a.in.every((value, index) => value === b.in[index]);
  }
  if ("in" in b) return false;
  return a.from === b.from && a.to === b.to;
}

function matches<Row>(
  row: Row,
  name: string,
  filter: CrossFilter,
  dimensions: CrossFilterDimensions<Row>,
): boolean {
  const dimension = dimensions[name];
  // A filter for a name that isn't there is ignored, so an old address doesn't break the page.
  if (!dimension) return true;
  const value = dimension.value(row);
  // A row without a value passes only while its dimension has no filter.
  if (value === undefined || value === null) return false;
  if ("in" in filter) return filter.in.includes(value);
  if (typeof value !== "number") return false;
  if (filter.from !== undefined && value < filter.from) return false;
  return filter.to === undefined || value <= filter.to;
}

function passes<Row>(
  row: Row,
  filters: CrossFilters,
  dimensions: CrossFilterDimensions<Row>,
): boolean {
  for (const name of Object.keys(filters)) {
    if (!matches(row, name, filters[name], dimensions)) return false;
  }
  return true;
}

/**
 * One set of rows and many charts: a pick in one filters all the others. `rowsFor(name)` leaves that
 * dimension's own filter out, so a chart keeps every bar and has something left to pick. Each answer
 * is kept until the rows or a filter changes, so ten charts over the same rows filter once and not
 * ten times. Nothing of the browser is touched, and on a server it gives the rows unfiltered.
 */
export function useCrossFilter<Row>(
  rows: Row[],
  dimensions: CrossFilterDimensions<Row>,
  options: UseCrossFilterOptions = {},
): UseCrossFilterResult<Row> {
  const { filters: held, defaultFilters, onFiltersChange } = options;
  const given = useMemo(() => clean(held), [held]);
  const [own, setOwn] = useState<CrossFilters>(() => clean(defaultFilters));
  const filters = held === undefined ? own : given;

  // What this render works with. The answers below are kept against these, and read at the time of
  // the call, so that a chart rendered later in the same commit still gets the newest rows.
  const source = useRef({ rows, dimensions, filters, onFiltersChange });
  source.current = { rows, dimensions, filters, onFiltersChange };
  const cache = useRef<Cache<Row> | null>(null);

  const snapshot = useCallback((): Cache<Row> => {
    const { rows: all, dimensions: dims, filters: now } = source.current;
    const last = cache.current;
    if (last && last.rows === all && last.dimensions === dims && last.filters === now) return last;
    const next: Cache<Row> = { rows: all, dimensions: dims, filters: now, all: undefined, per: new Map() };
    cache.current = next;
    return next;
  }, []);

  const present = snapshot();
  if (present.all === undefined) {
    present.all = present.rows.filter((row) => passes(row, present.filters, present.dimensions));
  }

  const rowsFor = useCallback(
    (name: string): Row[] => {
      const now = snapshot();
      const kept = now.per.get(name);
      if (kept !== undefined) return kept;
      // Every filter but this dimension's own, so that the chart keeps its other bars to pick.
      const next = now.rows.filter(
        (row) =>
          Object.keys(now.filters).every((other) =>
            other === name ? true : matches(row, other, now.filters[other], now.dimensions),
          ),
      );
      now.per.set(name, next);
      return next;
    },
    [snapshot],
  );

  const ask = useStableCallback((next: CrossFilters) => {
    // Written at once, so that a second change in the same event builds on the first.
    source.current.filters = next;
    setOwn(next);
    source.current.onFiltersChange?.(next);
  });

  const setFilter = useStableCallback((name: string, filter: CrossFilter | null) => {
    const last = source.current.filters;
    const next = { ...last };
    const wanted = normalise(filter);
    if (wanted) next[name] = wanted;
    else delete next[name];
    if (same(last[name], next[name])) return;
    ask(next);
  });

  const clear = useStableCallback(() => {
    if (Object.keys(source.current.filters).length === 0) return;
    ask({});
  });

  return { rows: present.all, rowsFor, filters, setFilter, clear, count: present.all.length, total: rows.length };
}
