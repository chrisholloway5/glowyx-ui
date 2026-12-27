"use client";

import { toast, useStableCallback } from "glowyx-ui";
import { useEffect, useState, useSyncExternalStore } from "react";
import { NotAllowed } from "./rights";

/*
 * What the server has answered, kept while the panel is open: a page that somebody comes back to is there at
 * once and, after half a minute, is asked for again behind it. So is all that stands there when somebody
 * comes back to the window: others have gone on working. If you know TanStack Query or SWR, take one of
 * them in place of this file; the pages only need `useAnswer`, `prepare`, `put` and `refresh`.
 */

/** For so long, in milliseconds, an answer is taken as it is. */
const FRESH = 30_000;

interface State<T> {
  data: T | undefined;
  error: unknown;
  loading: boolean;
  /** How often anything had been changed when it was asked for. */
  round: number;
  /** When it was asked for. */
  at: number;
}

export interface Answer<T> {
  status: "pending" | "success" | "error";
  data: T | undefined;
  error: unknown;
  /** Whether a newer answer is on its way while an old one stands. */
  refetching: boolean;
  refetch: () => void;
}

const waiting: State<never> = {
  data: undefined,
  error: undefined,
  loading: true,
  round: -1,
  at: 0,
};
const answers = new Map<string, State<unknown>>();
const requests = new Map<string, AbortController>();
const listeners = new Set<() => void>();
let round = 0;

const tell = () => {
  for (const listener of [...listeners]) listener();
};
/** Whether a message says that the server doesn't answer. It goes with the next answer. */
let isSilent = false;

let left = 0;
const onLeave = () => {
  left = Date.now();
};
const onReturn = () => {
  if (Date.now() - left > FRESH) refresh();
};
const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    addEventListener("blur", onLeave);
    addEventListener("focus", onReturn);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    removeEventListener("blur", onLeave);
    removeEventListener("focus", onReturn);
  };
};

type Load<T> = (signal: AbortSignal) => Promise<T>;

function ask<T>(key: string, load: Load<T>, again = false) {
  const last = answers.get(key);
  const isFresh =
    last?.round === round &&
    (last.loading || (last.error === undefined && Date.now() - last.at < FRESH));
  if (isFresh && !again) return;
  requests.get(key)?.abort();
  const request = new AbortController();
  requests.set(key, request);
  const mine = { round, at: Date.now() };
  answers.set(key, { data: last?.data, error: undefined, loading: true, ...mine });
  tell();
  const settle = (state: Partial<State<unknown>>) => {
    if (request.signal.aborted) return;
    requests.delete(key);
    answers.set(key, { data: undefined, error: undefined, loading: false, ...mine, ...state });
    tell();
  };
  load(request.signal).then(
    (data) => {
      settle({ data });
      if (isSilent) toast.dismiss("silent");
      isSilent = false;
    },
    (error: unknown) => {
      const isKept = last?.data !== undefined && !(error instanceof NotAllowed);
      settle({ data: isKept ? last.data : undefined, error });
      // What stands there stays, with a form that somebody may be filling in, but not without a word.
      if (isKept && !request.signal.aborted) {
        isSilent = true;
        toast.warning("The server doesn’t answer", {
          id: "silent",
          description: "What stands here may have changed in the meantime.",
        });
      }
    },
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
    // An answer that stands there counts for more than a later question that failed.
    status:
      state.data !== undefined
        ? "success"
        : state.error !== undefined
          ? "error"
          : data === undefined
            ? "pending"
            : "success",
    data,
    error: state.error,
    refetching: state.loading && data !== undefined,
    refetch: () => {
      if (key !== null) ask(key, request, true);
    },
  };
}
