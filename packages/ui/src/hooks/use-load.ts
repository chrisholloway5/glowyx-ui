"use client";

import { useCallback, useEffect, useInsertionEffect, useRef, useState } from "react";
import { retry } from "../lib/retry.js";
import { useStore } from "../lib/use-store.js";

/** `idle` while nothing is wanted or somebody stopped it, then `loading`, `success` or `error`. */
export type LoadStatus = "idle" | "loading" | "success" | "error";

export interface UseLoadRequest {
  /** What is loaded. */
  key: string;
  /** Aborted when nobody waits for the answer any more. Hand it to `fetch`. */
  signal: AbortSignal;
}

export interface UseLoadOptions<T> {
  /** What `data` is while nothing has been loaded yet. */
  initial?: T | undefined;
  /** Leaves the data of the key before in place while a new one loads. Default `true`. */
  keepPrevious?: boolean | undefined;
  /**
   * For how many milliseconds an answer is good enough for a part that comes later. While another
   * part is there it is for a second at least. Default `0`.
   */
  freshFor?: number | undefined;
  /** Loads again when the window is come back to, or every so many milliseconds. */
  again?: { onFocus?: boolean | undefined; every?: number | undefined } | undefined;
  /** How many more times to try after a failure, with growing pauses. Default `0`. */
  tries?: number | undefined;
}

export interface UseLoadReturn<T> {
  /** What was loaded, the old value while the new one comes, or `initial`. */
  data: T | undefined;
  /** What `load` threw, while `status` is `error`. */
  error: unknown;
  status: LoadStatus;
  /** Whether `data` is older than what was asked for. */
  isStale: boolean;
  /** Loads again, for every part with this key. Resolves when that has ended, well or not. */
  reload: () => Promise<void>;
  /** Ends the request, for every part with this key. */
  stop: () => void;
  /** Puts data in place of what was loaded. An answer that is on its way no longer counts. */
  set: (next: T | ((old: T | undefined) => T)) => void;
}

type Load<T> = (request: UseLoadRequest) => Promise<T> | T;

interface State {
  data?: unknown | undefined;
  error?: unknown | undefined;
  status: LoadStatus;
}

interface Entry {
  state: State;
  /** How many parts want it. */
  users: number;
  /** When the data came, when it was last asked for, and when that ended, well or not. */
  at: number;
  asked: number;
  ended: number;
  run?: { controller: AbortController; done: Promise<void>; end: () => void } | undefined;
  drop?: ReturnType<typeof setTimeout> | undefined;
}

// Only effects and events write here, so it stays empty on a server.
const entries = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

const NOTHING: State = { status: "idle" };
const PENDING: State = { status: "loading" };
/** A part that comes this soon after an answer, a failure or a stop was drawn because of it. */
const JUST_NOW = 1000;

function put(key: string, entry: Entry, state: State) {
  entry.state = state;
  for (const listener of listeners.get(key) ?? []) listener();
}

function halt(entry: Entry) {
  const { run } = entry;
  entry.run = undefined;
  run?.controller.abort();
  // Also for a load that doesn't heed the signal.
  run?.end();
}

function start<T>(key: string, load: Load<T>, tries: number): Promise<void> {
  const entry = entries.get(key);
  if (!entry) return Promise.resolve();
  const before = entry.run;
  const controller = new AbortController();
  const { signal } = controller;
  let end = () => {};
  const done = new Promise<void>((resolve) => {
    end = resolve;
  });
  // Who waits for the one before waits for this one: the answer isn't there yet.
  const run = { done, end, ...before, controller };
  entry.run = run;
  before?.controller.abort();
  entry.asked = Date.now();
  put(key, entry, { ...entry.state, status: "loading", error: undefined });
  const settle = (state: State) => {
    // Something later has taken its place.
    if (entry.run !== run) return;
    entry.ended = Date.now();
    if (state.status === "success") entry.at = entry.ended;
    entry.run = undefined;
    put(key, entry, state);
    run.end();
  };
  retry((attempt) => load({ key, signal: attempt.signal }), {
    signal,
    attempts: tries + 1,
  }).then(
    (data) => settle({ data, status: "success" }),
    (error: unknown) => settle({ ...entry.state, status: "error", error }),
  );
  return run.done;
}

/** Stops what runs: the data there is, or nothing. */
function rest(key: string, entry: Entry) {
  if (!entry.run) return;
  halt(entry);
  entry.ended = Date.now();
  put(key, entry, { ...entry.state, status: "data" in entry.state ? "success" : "idle" });
}

/** Counts a part that wants this key, and returns what lets it go again. */
function hold(key: string, freshFor: number) {
  let entry = entries.get(key);
  if (!entry) {
    entry = { state: PENDING, users: 0, at: 0, asked: 0, ended: 0 };
    entries.set(key, entry);
  }
  const mine = entry;
  clearTimeout(mine.drop);
  mine.users += 1;
  return () => {
    mine.users -= 1;
    // Later: React's strict mode takes an effect away and brings it straight back.
    queueMicrotask(() => {
      if (mine.users > 0 || entries.get(key) !== mine) return;
      rest(key, mine);
      // Two that go together come here twice, and a forgotten timer would take the entry of the next.
      clearTimeout(mine.drop);
      const left = "data" in mine.state ? mine.at + freshFor - Date.now() : 0;
      if (left <= 0) entries.delete(key);
      // A longer time, such as for ever, would make the timer run at once.
      else if (left < 2 ** 31) mine.drop = setTimeout(() => entries.delete(key), left);
    });
  };
}

/** The entry of a key that some part still wants. */
function wanted(key: string | null): Entry | undefined {
  const entry = entries.get(key as string);
  return entry && entry.users > 0 ? entry : undefined;
}

/**
 * Loads something for a page by a key: the state, the old value while the new one comes, a stop and
 * another try. Parts with the same key share one request and one answer, so the key has to say all
 * that the answer depends on. Only a new `key` starts it, not a new `load`. It keeps nothing on a
 * server, and ends its request when the last part with the key is gone.
 */
export function useLoad<T>(
  key: string | null,
  load: (request: UseLoadRequest) => Promise<T> | T,
  options: UseLoadOptions<T> = {},
): UseLoadReturn<T> {
  const { initial, keepPrevious = true, freshFor = 0, again, tries = 0 } = options;
  const latest = useRef({ load, tries, freshFor });
  useInsertionEffect(() => {
    latest.current = { load, tries, freshFor };
  });

  const subscribe = useCallback(
    (listener: () => void) => {
      if (key === null) return () => {};
      let set = listeners.get(key);
      if (!set) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(listener);
      return () => {
        set.delete(listener);
        if (set.size === 0) listeners.delete(key);
      };
    },
    [key],
  );
  const state = useStore(
    subscribe,
    () => (key === null ? NOTHING : (entries.get(key)?.state ?? PENDING)),
    () => (key === null ? NOTHING : PENDING),
  );

  useEffect(() => {
    if (key === null) return;
    const release = hold(key, latest.current.freshFor);
    const entry = entries.get(key) as Entry;
    const { load, tries, freshFor } = latest.current;
    const fresh = entry.state.status === "success" && Date.now() - entry.at < freshFor;
    // Else what is drawn only while nothing loads would ask, go, come back and ask, without end.
    const caused = entry.users > 1 && Date.now() - entry.ended < JUST_NOW;
    if (!entry.run && !fresh && !caused) start(key, load, tries);
    return release;
  }, [key]);

  const { onFocus, every = 0 } = again ?? {};
  useEffect(() => {
    if (key === null) return;
    const refresh = (age: number, since: "at" | "asked") => {
      const entry = wanted(key);
      if (!entry || entry.run || Date.now() - entry[since] < age) return;
      start(key, latest.current.load, latest.current.tries);
    };
    const back = () => {
      if (document.visibilityState !== "hidden") refresh(latest.current.freshFor, "at");
    };
    if (onFocus) {
      window.addEventListener("focus", back);
      document.addEventListener("visibilitychange", back);
    }
    // A hidden page isn't looked at, so it isn't asked for. Nine tenths, so that two parts with one
    // key don't ask twice as often.
    const timer =
      every > 0 && every < 2 ** 31
        ? setInterval(() => {
            if (document.visibilityState !== "hidden") refresh(every * 0.9, "asked");
          }, every)
        : undefined;
    return () => {
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", back);
      clearInterval(timer);
    };
  }, [key, onFocus, every]);

  // What was shown last, for the time that the next key takes.
  const [kept, setKept] = useState<{ data: unknown } | null>(null);
  if (key === null) {
    if (kept) setKept(null);
  } else if ("data" in state && (!kept || !Object.is(kept.data, state.data))) {
    setKept({ data: state.data });
  }

  let data = initial;
  if ("data" in state) data = state.data as T;
  else if (keepPrevious && kept && state.status === "loading") data = kept.data as T;

  const reload = useCallback(
    () =>
      wanted(key)
        ? start(key as string, latest.current.load, latest.current.tries)
        : Promise.resolve(),
    [key],
  );
  const stop = useCallback(() => {
    const entry = wanted(key);
    if (entry) rest(key as string, entry);
  }, [key]);
  const set = useCallback(
    (next: T | ((old: T | undefined) => T)) => {
      const entry = wanted(key);
      if (!entry) return;
      const data =
        typeof next === "function"
          ? (next as (old: T | undefined) => T)(entry.state.data as T | undefined)
          : next;
      halt(entry);
      entry.at = Date.now();
      put(key as string, entry, { data, status: "success" });
    },
    [key],
  );

  return {
    data,
    error: state.error,
    status: state.status,
    isStale: data !== undefined && state.status !== "success",
    reload,
    stop,
    set,
  };
}
