"use client";

import { useStableCallback } from "glowyx-ui";
import { useEffect, useState, useSyncExternalStore } from "react";

/*
 * What the server has answered, kept while the panel is open: a page that somebody comes back to is there at
 * once and is asked for again behind it. If you know TanStack Query or SWR, take one of them in place of
 * this file; the pages only need `useAnswer`, `prepare` and `refresh`.
 */

interface State<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  /** How often anything had been changed when it was asked for. */
  round: number;
}

export interface Answer<T> {
  status: "pending" | "success" | "error";
  data: T | undefined;
  error: unknown;
  /** Whether a newer answer is on its way while an old one stands. */
  refetching: boolean;
  refetch: () => void;
}

const waiting: State<never> = { data: undefined, error: undefined, loading: true, round: -1 };
const answers = new Map<string, State<unknown>>();
const requests = new Map<string, AbortController>();
const listeners = new Set<() => void>();
let round = 0;

const tell = () => {
  for (const listener of [...listeners]) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

type Load<T> = (signal: AbortSignal) => Promise<T>;

function ask<T>(key: string, load: Load<T>, again = false) {
  const last = answers.get(key);
  if (last && last.round === round && !again) return;
  requests.get(key)?.abort();
  const request = new AbortController();
  requests.set(key, request);
  const mine = round;
  answers.set(key, { data: last?.data, error: undefined, loading: true, round: mine });
  tell();
  const settle = (state: Partial<State<unknown>>) => {
    if (request.signal.aborted) return;
    requests.delete(key);
    answers.set(key, { data: undefined, error: undefined, loading: false, round: mine, ...state });
    tell();
  };
  load(request.signal).then(
    (data) => settle({ data }),
    (error: unknown) => settle({ data: last?.data, error }),
  );
}

/** Asks ahead of time, for what somebody is about to open. */
export const prepare = <T>(key: string, load: Load<T>) => ask(key, load);

/** What the server has just been told is known already, and stands there until it is asked again. */
export function put<T>(key: string, data: T) {
  answers.set(key, { ...(answers.get(key) ?? waiting), data, error: undefined });
  tell();
}

/** Something was changed: what stands on the page is asked for again, and the rest when it is next opened. */
export function refresh() {
  round++;
  tell();
}

/** Forgets everything: somebody else is there now, or another server answers. */
export function forget() {
  for (const request of requests.values()) request.abort();
  requests.clear();
  answers.clear();
  refresh();
}

/**
 * The answer that `key` names. `null` asks for nothing yet. With `keep`, the last answer stays in sight while
 * that of another key is on its way: for the next page of a list.
 */
export function useAnswer<T>(
  key: string | null,
  load: Load<T>,
  { keep = false }: { keep?: boolean } = {},
): Answer<T> {
  const state = useSyncExternalStore(
    subscribe,
    () => (key === null ? waiting : (answers.get(key) ?? waiting)),
    () => waiting,
  ) as State<T>;
  const now = useSyncExternalStore(
    subscribe,
    () => round,
    () => 0,
  );
  const request = useStableCallback(load);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another round asks again
  useEffect(() => {
    if (key !== null) ask(key, request);
  }, [key, now, request]);

  const [last, setLast] = useState(state);
  if (state.data !== undefined && state !== last) setLast(state);
  // `null` is an answer too: that there is nothing of the kind.
  const data = state.data !== undefined ? state.data : keep ? last.data : undefined;
  return {
    status: state.error !== undefined ? "error" : data === undefined ? "pending" : "success",
    data,
    error: state.error,
    refetching: state.loading && data !== undefined,
    refetch: () => {
      if (key !== null) ask(key, request, true);
    },
  };
}
