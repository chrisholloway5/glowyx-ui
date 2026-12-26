"use client";

import { type TableView, tableFromSearch, tableToSearch } from "glowyx-ui";
import { useEffect, useSyncExternalStore } from "react";
import { orderColumns, orderDefaults, pageSizes } from "./orders";
import { findOrderIds, type OrderQuery } from "./server";

/*
 * Working through a list, order by order. The list is taken down once, when somebody opens an order from it,
 * so that nothing slips while its orders change their state and no longer match.
 */

const options = { columns: orderColumns, defaults: orderDefaults, pageSizes };

/** What a query of the orders page asks for. */
export const readOrders = (search: string) => tableFromSearch(search, options);

/** The query for a state of the table, for a link. */
export const writeOrders = (state: Parameters<typeof tableToSearch>[0], search = "") =>
  tableToSearch(state, { ...options, search });

/**
 * The query that an order's address carries of its list: what is searched, filtered and sorted. The page and
 * the columns are left out. All orders, newest first, have to be said, or it would name no list.
 */
export const listOf = ({ search, filters, sort }: OrderQuery) =>
  writeOrders({ search, filters, sort }) || "sort=-id";

/** The list that an order's address names, or `null` for an order that was opened alone. */
export function listIn(params: URLSearchParams): string | null {
  const asked = readOrders(params.toString());
  const { search, filters } = asked;
  // Read and written again, so that what isn't a list's isn't taken for one.
  return params.has("sort") || search || filters.length > 0 ? listOf(asked) : null;
}

/** The query of a saved view. */
export const listOfView = ({ state }: TableView) =>
  listOf({ search: "", filters: [], sort: orderDefaults.sort, ...state });

/** In place of a number in an order's address: the first order of the list, and what stands after the last. */
export const FIRST = "first";
export const END = "end";

export interface Walk {
  ids: readonly string[];
  /** Those that somebody has dealt with on the way. */
  done: ReadonlySet<string>;
}

const walks = new Map<string, Walk | "coming">();
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of [...listeners]) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Lists are taken down anew from here on: somebody is back at one, or at the beginning. */
export function endWalks() {
  if (walks.size === 0) return;
  walks.clear();
  tell();
}

export function markDone(list: string, id: string, isDone: boolean) {
  const walk = walks.get(list);
  if (!walk || walk === "coming") return;
  const done = new Set(walk.done);
  if (isDone) done.add(id);
  else done.delete(id);
  walks.set(list, { ...walk, done });
  tell();
}

/** The orders of a list, `null` until they are known. */
export function useWalk(list: string | null): Walk | null {
  const walk = useSyncExternalStore(
    subscribe,
    () => (list === null ? undefined : walks.get(list)),
    () => undefined,
  );
  useEffect(() => {
    if (list === null || walk) return;
    walks.set(list, "coming");
    findOrderIds(readOrders(list)).then(
      (ids) => {
        walks.set(list, { ids, done: new Set() });
        tell();
      },
      // The page itself says that the server doesn't answer.
      () => walks.delete(list),
    );
  }, [list, walk]);
  return walk && walk !== "coming" ? walk : null;
}
