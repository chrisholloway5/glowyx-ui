"use client";

import { useEffect, useRef, useState } from "react";
import type { ListedOrder } from "./order-list-data";
import type { OrderListQuery } from "./order-list-find";

export interface OrderListPage {
  orders: readonly ListedOrder[];
  /** How many fit in all. */
  total: number;
}

/** Looks through all orders on your server. `after` is how many of them the page has already. */
export type OrderListFind = (
  query: OrderListQuery & { after: number },
  options: { signal: AbortSignal },
) => Promise<OrderListPage>;

interface Answer extends OrderListPage {
  key: string;
}

/**
 * The orders of a server, page by page. The last answer stays while a new one is asked for, and also when that
 * fails: an old list with its time on it is worth more than none.
 */
export function useOrderPages(
  find: OrderListFind | undefined,
  query: OrderListQuery,
  /** What the page came with: the first orders of all. */
  first: OrderListPage,
) {
  const key = JSON.stringify(query);
  const [answer, setAnswer] = useState<Answer>({
    key: JSON.stringify({ text: "", year: null, kind: "all" }),
    ...first,
  });
  const [failed, setFailed] = useState<string>();
  const [tries, setTries] = useState(0);
  const latest = useRef({ find, query });
  useEffect(() => {
    latest.current = { find, query };
  });
  const isStale = find !== undefined && answer.key !== key;

  // biome-ignore lint/correctness/useExhaustiveDependencies: the key is the query, and a try is a new one
  useEffect(() => {
    const { find, query } = latest.current;
    if (!find || !isStale) return;
    const stop = new AbortController();
    setFailed(undefined);
    find({ ...query, after: 0 }, { signal: stop.signal }).then(
      (page) => {
        if (!stop.signal.aborted) setAnswer({ key, ...page });
      },
      (error: unknown) => {
        if (stop.signal.aborted) return;
        console.error(error);
        setFailed(key);
      },
    );
    return () => stop.abort();
  }, [key, isStale, tries]);

  const more = async ({ signal }: { signal: AbortSignal }) => {
    if (!find) return;
    const next = await find({ ...query, after: answer.orders.length }, { signal });
    if (signal.aborted) return;
    setAnswer((now) => {
      if (now.key !== key) return now;
      // An order that came in between has pushed the others on: none stands there twice.
      const known = new Set(now.orders.map(({ number }) => number));
      const fresh = next.orders.filter(({ number }) => !known.has(number));
      return { key, total: next.total, orders: [...now.orders, ...fresh] };
    });
  };
  return {
    ...answer,
    isAsking: isStale && failed !== key,
    hasFailed: isStale && failed === key,
    retry: () => {
      setFailed(undefined);
      setTries((times) => times + 1);
    },
    more,
  };
}
