"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import {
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
  /** Writes the address in place of `window.history`, for a router of its own. */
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
  toggleFilter: (field: string, value: string | number) => void;
  setSelection: (key: string, value: string | null) => void;
  /** Changes several things in one step of the history. */
  set: (change: Partial<DashboardState>, options?: SetDashboardOptions) => void;
  /** Takes over a query, such as that of a saved view. */
  apply: (search: DashboardSearch) => void;
  /** The query that a change would give, for a link or a saved view. */
  queryFor: (change: Partial<DashboardState>) => string;
  /** Another query in its shortest form, to compare with `query`. */
  normalize: (search: DashboardSearch) => string;
  /** Back to the defaults. */
  clear: () => void;
  /** What a link said that nobody knows any more, as "Country: xx". */
  dropped: readonly string[];
  isDefault: boolean;
  /** "Last 30 days, Germany, on phones". */
  describe: () => string;
  /** The query of the dashboard alone: `"?period=last-7-days"`, or `""`. */
  query: string;
  /** While a router, or React, is still at work on a change. */
  pending: boolean;
}

const same = (value: unknown) => value as readonly string[];
const field: AddressField<readonly string[]> = { defaultValue: [], read: same, write: same };

/**
 * The period, the filters and the chosen marks of a page in one place, kept in the address, so that
 * a link shows what its sender saw. A default is left out, and what nobody knows any more is named
 * in `dropped`. On a server, `parseDashboardState` reads the same query.
 */
export function useDashboardState(options: UseDashboardStateOptions): UseDashboardStateResult {
  const { schema, store = "address", initial = "", navigate } = options;
  const [pending, startTransition] = useTransition();
  const fields = Object.fromEntries(dashboardParams(schema).map((name) => [name, field]));
  const [address, setAddress] = useAddressState(fields, {
    history: "push",
    initial,
    navigate: navigate && ((search, history) => startTransition(() => navigate(search, history))),
  });
  const [memory, setMemory] = useState<DashboardTexts>(() => dashboardTextsIn(initial, schema));
  const texts: DashboardTexts = store === "memory" ? memory : address;

  const key = JSON.stringify(texts);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key says when the texts change.
  const state = useMemo(
    () => dashboardFromTexts(texts, options),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as said above
    [key, schema, options.defaults, options.presets],
  );
  const query = dashboardStateToQuery(state, options);

  const change = useStableCallback(
    (
      next: (last: DashboardState) => Partial<DashboardState>,
      { history = "push" }: SetDashboardOptions = {},
    ) => {
      const write = (last: DashboardTexts) => {
        const before = dashboardFromTexts(last, options);
        return dashboardTexts({ ...before, ...next(before) }, options);
      };
      if (store === "memory") startTransition(() => setMemory(write));
      else setAddress((last) => write(last), { history });
    },
  );

  const set = useCallback<UseDashboardStateResult["set"]>(
    (next, how) => change(() => next, how),
    [change],
  );
  const setPeriod = useCallback<UseDashboardStateResult["setPeriod"]>(
    (period, how) => change(() => ({ period }), how),
    [change],
  );
  const setFilter = useStableCallback<Parameters<UseDashboardStateResult["setFilter"]>, void>(
    (id, filter, how) => {
      const kind = schema[id]?.kind;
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
  const toggleFilter = useCallback<UseDashboardStateResult["toggleFilter"]>(
    (id, value) =>
      change(({ filters }) => {
        const old = filters.find((each) => each.field === id);
        const held = old?.operator === "is" ? [old.value].flat().map(String) : [];
        const text = String(value);
        const next = held.includes(text) ? held.filter((each) => each !== text) : [...held, text];
        const others = filters.filter((each) => each.field !== id);
        // Without a value it is unfinished, and so it goes.
        return { filters: [...others, { id, field: id, operator: "is", value: next }] };
      }),
    [change],
  );
  const setSelection = useCallback<UseDashboardStateResult["setSelection"]>(
    (name, value) =>
      change(({ selection }) => {
        const others = Object.fromEntries(Object.entries(selection).filter(([k]) => k !== name));
        return { selection: value === null ? others : { ...others, [name]: value } };
      }),
    [change],
  );
  const apply = useCallback<UseDashboardStateResult["apply"]>(
    (search) => change(() => parseDashboardState(search, options)),
    [change, options],
  );
  const clear = useCallback(() => apply(""), [apply]);
  const queryFor: UseDashboardStateResult["queryFor"] = (next) =>
    dashboardStateToQuery({ ...state, ...next }, options);
  const normalize: UseDashboardStateResult["normalize"] = (search) =>
    dashboardStateToQuery(parseDashboardState(search, options), options);

  const locale = useFormatLocale(options.locale);
  const describe = () =>
    describeDashboardState(state, {
      schema,
      presets: options.presets,
      labels: options.labels,
      locale,
    });

  return {
    period: state.period,
    filters: state.filters,
    selection: state.selection,
    dropped: state.dropped,
    setPeriod,
    setFilter,
    toggleFilter,
    setSelection,
    set,
    apply,
    queryFor,
    normalize,
    clear,
    isDefault: query === "",
    describe,
    query,
    pending,
  };
}
