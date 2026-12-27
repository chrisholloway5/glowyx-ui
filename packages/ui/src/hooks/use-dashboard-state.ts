"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
  type DashboardChange,
  type DashboardDropped,
  type DashboardOptions,
  type DashboardPeriod,
  type DashboardSearch,
  type DashboardState,
  type DashboardTexts,
  dashboardFromTexts,
  dashboardParams,
  dashboardStateToQuery,
  dashboardTexts,
  dashboardTextsIn,
  parseDashboardState,
} from "../lib/dashboard-state.js";
import { type DashboardStateLabels, describeDashboardState } from "../lib/dashboard-words.js";
import type { QueryCondition } from "../lib/query-conditions.js";
import { type AddressField, useAddressState } from "./use-address-state.js";
import { useFormatLocale } from "./use-format-locale.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseDashboardStateOptions extends DashboardOptions {
  /** `"memory"` keeps the state in the page and leaves the address alone. Default `"address"`. */
  store?: "address" | "memory" | undefined;
  /** The query as the server has it, for the first render. Without it that shows the defaults. */
  initial?: DashboardSearch | undefined;
  /** Writes the address in place of `window.history`, for a router that keeps a state of its own. */
  navigate?: ((search: string, history: "replace" | "push") => void) | undefined;
  /** For the numbers and dates of `describe()`. Default: the reader's, "en-US" on a server. */
  locale?: Intl.LocalesArgument | undefined;
  /** Your own words for `describe()`. */
  labels?: Partial<DashboardStateLabels> | undefined;
}

export interface SetDashboardOptions {
  /** Whether Back returns to what was before. Default: `"push"`, and `"replace"` while typing. */
  history?: "replace" | "push" | undefined;
}

export interface UseDashboardStateResult extends DashboardState {
  setPeriod: (period: DashboardPeriod, options?: SetDashboardOptions) => void;
  /** Sets the filter of one field, or takes it away with `null` or an unfinished one. */
  setFilter: (
    field: string,
    filter: Pick<QueryCondition, "operator" | "value"> | null,
    options?: SetDashboardOptions,
  ) => void;
  /** Adds a value to "is" of a field, or takes it out: what a press on a bar of a chart does. */
  toggleFilter: (
    field: string,
    value: string | number | boolean,
    options?: SetDashboardOptions,
  ) => void;
  setSelection: (key: string, value: string | null, options?: SetDashboardOptions) => void;
  /** Changes several things in one step of the history. */
  set: (change: DashboardChange, options?: SetDashboardOptions) => void;
  /** Takes over a query, such as that of a saved view, as if somebody had opened its link. */
  apply: (search: DashboardSearch, options?: SetDashboardOptions) => void;
  /** The query that a change would give, for a link or a saved view. */
  queryFor: (change: DashboardChange) => string;
  /** Another query in its shortest form, to compare with `query`. */
  normalize: (search: DashboardSearch) => string;
  /** Back to the defaults. */
  clear: () => void;
  /** What a link said that nobody knows any more. At most one for each name. */
  dropped: readonly DashboardDropped[];
  isDefault: boolean;
  /** "Last 30 days, Germany, on phones". */
  describe: () => string;
  /** The query of the dashboard alone: `"?period=last-7-days"`, or `""`. */
  query: string;
  /** While the router that `navigate` calls is at work on a change. */
  pending: boolean;
}

const same = (value: unknown) => value as readonly string[];
const param: AddressField<readonly string[]> = { defaultValue: [], read: same, write: same };
const none = {};

/** The last value as long as the new one says the same, so that an effect can depend on it. */
function useKept<T>(value: T): T {
  const key = JSON.stringify(value);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key says when the value changes.
  return useMemo(
    () => value,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as said above
    [key],
  );
}

/** A state with some of it changed. What is `undefined` stays. */
function withChange(last: DashboardState, change: DashboardChange): DashboardState {
  const { period = last.period, filters = last.filters, selection = last.selection } = change;
  return { period, filters, selection };
}

/**
 * The period, the filters and the chosen marks of a page in one place, kept in the address, so that
 * a link shows what its sender saw. A default is left out, and what nobody knows any more is named
 * in `dropped`. On a server, `parseDashboardState` reads the same query.
 */
export function useDashboardState(options: UseDashboardStateOptions): UseDashboardStateResult {
  const { fields, prefix, store = "address", initial = "", navigate } = options;
  const isMemory = store === "memory";
  const [pending, startTransition] = useTransition();
  const params = Object.fromEntries(dashboardParams(fields).map((name) => [name, param]));
  const [address, setAddress] = useAddressState<Record<string, typeof param>>(
    isMemory ? none : params,
    {
      prefix,
      initial,
      navigate: navigate && ((search, history) => startTransition(() => navigate(search, history))),
    },
  );
  const [memory, setMemory] = useState<DashboardTexts>(() => dashboardTextsIn(initial, options));

  const state = dashboardFromTexts(isMemory ? memory : address, options);
  const query = dashboardStateToQuery(state, options);

  const write = useStableCallback(
    (
      next: (last: DashboardTexts) => DashboardTexts,
      { history = "push" }: SetDashboardOptions = {},
    ) => {
      if (isMemory) setMemory(next);
      else setAddress(next, { history });
    },
  );
  const change = useStableCallback(
    (next: (last: DashboardState) => DashboardChange, how?: SetDashboardOptions) =>
      write((texts) => {
        const last = dashboardFromTexts(texts, options);
        return dashboardTexts(withChange(last, next(last)), options);
      }, how),
  );

  const set = useCallback<UseDashboardStateResult["set"]>(
    (next, how) => change(() => next, how),
    [change],
  );
  const setPeriod = useCallback<UseDashboardStateResult["setPeriod"]>(
    (period, how) => set({ period }, how),
    [set],
  );
  const setFilter = useStableCallback<Parameters<UseDashboardStateResult["setFilter"]>, void>(
    (id, filter, how) => {
      const kind = fields.find((field) => field.id === id)?.kind;
      const typed = kind === "text" || kind === "number";
      change(
        ({ filters }) => ({
          filters: [
            ...filters.filter((each) => each.field !== id),
            ...(filter ? [{ ...filter, id, field: id }] : []),
          ],
        }),
        { history: how?.history ?? (typed ? "replace" : "push") },
      );
    },
  );
  const toggleFilter = useStableCallback<Parameters<UseDashboardStateResult["toggleFilter"]>, void>(
    (id, value, how) => {
      const operator = fields.find((field) => field.id === id)?.multiple ? "include" : "is";
      change(({ filters }) => {
        const old = filters.find((each) => each.field === id);
        const held = old?.operator === operator ? [old.value].flat().map(String) : [];
        const text = String(value);
        const next = held.includes(text) ? held.filter((each) => each !== text) : [...held, text];
        const others = filters.filter((each) => each.field !== id);
        // Without a value it is unfinished, and so it goes.
        return { filters: [...others, { id, field: id, operator, value: next }] };
      }, how);
    },
  );
  const setSelection = useCallback<UseDashboardStateResult["setSelection"]>(
    (name, value, how) =>
      change(({ selection }) => {
        const others = Object.fromEntries(Object.entries(selection).filter(([k]) => k !== name));
        return { selection: value === null ? others : { ...others, [name]: value } };
      }, how),
    [change],
  );
  const apply = useStableCallback<Parameters<UseDashboardStateResult["apply"]>, void>(
    (search, how) => {
      const read = parseDashboardState(search, options);
      // What nobody knows goes along, as with a link that is opened: `dropped` names it.
      const texts =
        read.dropped.length > 0 ? dashboardTextsIn(search, options) : dashboardTexts(read, options);
      write(() => texts, how);
    },
  );
  const clear = useCallback(() => apply(""), [apply]);

  const locale = useFormatLocale(options.locale);
  return {
    period: useKept(state.period),
    filters: useKept(state.filters),
    selection: useKept(state.selection),
    dropped: useKept(state.dropped),
    setPeriod,
    setFilter,
    toggleFilter,
    setSelection,
    set,
    apply,
    queryFor: (next) => dashboardStateToQuery(withChange(state, next), options),
    normalize: (search) => dashboardStateToQuery(parseDashboardState(search, options), options),
    clear,
    isDefault: query === "",
    describe: () => describeDashboardState(state, { ...options, locale }),
    query,
    pending,
  };
}
