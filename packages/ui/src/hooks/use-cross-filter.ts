"use client";

import { useState } from "react";
import { useControllableState } from "./use-controllable-state.js";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * Some values, or a range with both its ends. Plain data, so it can be stored or stand in an address.
 */
export type CrossFilter =
  { in: readonly (string | number)[] } | { from?: number | undefined; to?: number | undefined };

/** The filters by the names of their dimensions. */
export type CrossFilters = Readonly<Record<string, CrossFilter>>;

/** What can be filtered, by name: how to read it from a row. */
export type CrossFilterDimensions<Row> = Readonly<
  Record<string, { value: (row: Row) => string | number | null | undefined }>
>;

export interface UseCrossFilterOptions {
  /** The filters, when you hold them. */
  filters?: CrossFilters | undefined;
  /** The filters at first. Default none. */
  defaultFilters?: CrossFilters | undefined;
  /** Called with all filters when one changes. */
  onFiltersChange?: ((filters: CrossFilters) => void) | undefined;
}

export interface CrossFilterModel<Row> {
  /** The rows that pass every filter, as for a table. */
  rows: readonly Row[];
  /** The rows for the chart of one dimension: those that pass every filter but its own. */
  rowsFor: (name: string) => readonly Row[];
  /** The filters by name. */
  filters: CrossFilters;
  /** Sets the filter of a dimension. `null`, an empty list and a range without ends take it away. */
  setFilter: (name: string, filter: CrossFilter | null) => void;
  /** Takes all filters away. */
  clear: () => void;
  /** How many rows pass every filter. */
  count: number;
  /** How many rows there are. */
  total: number;
}

/** A filter with the function that reads its value. */
type Step<Row> = readonly [read: (row: Row) => string | number | null | undefined, by: CrossFilter];

const isEmpty = (filter: CrossFilter | null | undefined) =>
  !filter ||
  ("in" in filter ? filter.in.length === 0 : filter.from === undefined && filter.to === undefined);

function isSame(a: CrossFilter | undefined, b: CrossFilter | undefined): boolean {
  if (a === b || !a || !b) return a === b;
  if ("in" in a) {
    return "in" in b && a.in.length === b.in.length && a.in.every((one, at) => one === b.in[at]);
  }
  return !("in" in b) && a.from === b.from && a.to === b.to;
}

function rowsThat<Row>(rows: readonly Row[], steps: readonly Step<Row>[]): readonly Row[] {
  if (steps.length === 0) return rows;
  const tests = steps.map(([read, by]) => {
    if ("in" in by) {
      const some = new Set<unknown>(by.in);
      return (row: Row) => some.has(read(row));
    }
    const { from = Number.NEGATIVE_INFINITY, to = Number.POSITIVE_INFINITY } = by;
    return (row: Row) => {
      const value = read(row);
      return typeof value === "number" && value >= from && value <= to;
    };
  });
  return rows.filter((row) => tests.every((test) => test(row)));
}

/**
 * One set of rows and many charts: a pick in one filters all the others, but never its own chart, or
 * all its other bars would be gone and nothing left to pick. An answer is kept until its rows or one
 * of its filters change, so a range that is dragged works out only what depends on it.
 */
export function useCrossFilter<Row>(
  rows: readonly Row[],
  dimensions: CrossFilterDimensions<Row>,
  { filters: filtersProp, defaultFilters = {}, onFiltersChange }: UseCrossFilterOptions = {},
): CrossFilterModel<Row> {
  const [filters, setFilters] = useControllableState<CrossFilters>({
    value: filtersProp,
    defaultValue: defaultFilters,
    onValueChange: onFiltersChange,
    name: "filters",
  });

  /** The last answer for each dimension, and under "" the one that every filter has a say in. */
  const [kept] = useState(
    () =>
      new Map<
        string,
        { from: readonly Row[]; steps: readonly Step<Row>[]; rows: readonly Row[] }
      >(),
  );
  const answer = (own: string, isTable: boolean): readonly Row[] => {
    const steps = Object.entries(filters).flatMap(([name, by]): Step<Row>[] => {
      // An address of last year may name what there is no more, or what every object has.
      const dimension = Object.hasOwn(dimensions, name) ? dimensions[name] : undefined;
      if (!dimension || isEmpty(by) || (!isTable && name === own)) return [];
      return [[dimension.value, by]];
    });
    const key = isTable ? "" : `=${own}`;
    const last = kept.get(key);
    if (
      last?.from === rows &&
      last.steps.length === steps.length &&
      last.steps.every(([read, by], at) => read === steps[at]?.[0] && isSame(by, steps[at]?.[1]))
    ) {
      return last.rows;
    }
    const found = rowsThat(rows, steps);
    kept.set(key, { from: rows, steps, rows: found });
    return found;
  };

  const setFilter = useStableCallback((name: string, filter: CrossFilter | null) => {
    setFilters((last) => {
      const next = filter && !isEmpty(filter) ? filter : undefined;
      if (isSame(last[name], next)) return last;
      if (next) return { ...last, [name]: next };
      return Object.fromEntries(Object.entries(last).filter(([other]) => other !== name));
    });
  });
  const clear = useStableCallback(() => {
    setFilters((last) => (Object.keys(last).length === 0 ? last : {}));
  });

  const passed = answer("", true);
  return {
    rows: passed,
    rowsFor: (name) => answer(name, false),
    filters,
    setFilter,
    clear,
    count: passed.length,
    total: rows.length,
  };
}
