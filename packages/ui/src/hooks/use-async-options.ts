"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";
import { useSteadyPending } from "./use-steady-pending.js";

export interface AsyncOptionsRequest {
  /** What was typed, without spaces around it. Empty for the list before anybody types. */
  query: string;
  /** Where the next page starts: what the page before gave back. `undefined` for the first page. */
  cursor: string | undefined;
  /** Aborted when nobody waits for the answer any more. Hand it to `fetch`. */
  signal: AbortSignal;
}

export interface AsyncOptionsPage<Item> {
  items: readonly Item[];
  /** Where the next page starts. Left out, or `null`, when this is the last one. */
  cursor?: string | null | undefined;
}

/**
 * `idle` while nothing was asked for with this text, `waiting` for a pause in the typing, `loading` a first page,
 * `loading-more` a further one, `ready` with an answer, and `error`.
 */
export type AsyncOptionsStatus =
  "idle" | "waiting" | "loading" | "loading-more" | "ready" | "error";

export interface AsyncOptionsLabels {
  loading: string;
  /** Said when an answer is there. `hasMore` is whether there are further pages. */
  results: (count: number, hasMore: boolean) => string;
  error: string;
}

export interface UseAsyncOptionsOptions<Item> {
  /** Asks your server for the items that fit the query. The newest one is used. */
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Item>>;
  /** How long the typing has to pause before a request goes out, in milliseconds. Default `250`. */
  delay?: number | undefined;
  /** How many characters it takes for a request. Default `0`, which also loads the empty query. */
  minLength?: number | undefined;
  /** Leaves the old items in place while new ones load, so that a list doesn't flash. Default `true`. */
  keepPrevious?: boolean | undefined;
  /** Keeps the answers, by query, until the component is gone. Default `true`. */
  cache?: boolean | undefined;
  /** What the empty query shows, such as recent choices. It is then never loaded. */
  initialItems?: readonly Item[] | undefined;
  /** The words of `statusText`. Default: "Loading", "12 results" and "Could not load, try again". */
  labels?: Partial<AsyncOptionsLabels> | undefined;
}

export interface AsyncOptions<Item> {
  /** The items to show. */
  items: readonly Item[];
  status: AsyncOptionsStatus;
  /** What `load` threw, while `status` is `error`. */
  error: unknown;
  /** Whether `loadMore` has another page to load. */
  hasMore: boolean;
  /** Loads the next page and adds it. Does nothing while something loads, after an error and at the end. */
  loadMore: () => void;
  /** Sends again what failed. */
  retry: () => void;
  /** The text as it was typed. */
  query: string;
  /**
   * Takes the text and asks for its items after the pause. Goes straight on `onInputValueChange` of
   * a Combobox or `onValueChange` of an Autocomplete: a text that comes from choosing an item is
   * then kept, but not asked for.
   */
  setQuery: (query: string, details?: { reason: string }) => void;
  /** Loads the current query when the list opens, if it isn't there yet. Goes on `onOpenChange`. */
  onOpenChange: (open: boolean) => void;
  /** A line for a polite live region. Empty for the first 300 ms of a wait, so quick answers stay quiet. */
  statusText: string;
}

interface Answer<Item> {
  items: readonly Item[];
  cursor: string | null;
}

interface State<Item> extends Answer<Item> {
  status: AsyncOptionsStatus;
  error: unknown;
}

const englishLabels: AsyncOptionsLabels = {
  loading: "Loading",
  results: (count) =>
    count === 0 ? "No results" : `${count} ${count === 1 ? "result" : "results"}`,
  error: "Could not load, try again",
};

/**
 * Loads the options of a list while somebody types: one request after a pause, the old one aborted,
 * and an answer that comes late never in place of a newer one. Nothing is loaded before the list
 * opens or somebody types. The items come filtered, so switch off the filter of the list itself.
 */
export function useAsyncOptions<Item>({
  load,
  delay = 250,
  minLength = 0,
  keepPrevious = true,
  cache = true,
  initialItems,
  labels,
}: UseAsyncOptionsOptions<Item>): AsyncOptions<Item> {
  const [query, setText] = useState("");
  const [state, setState] = useState<State<Item>>(() => ({
    status: "idle",
    items: initialItems ?? [],
    cursor: null,
    error: undefined,
  }));

  // What events need at once, before the next render.
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const now = useRef({
    /** The query as it is asked for. */
    key: "",
    open: false,
    answers: new Map<string, Answer<Item>>(),
    /** The query whose answer is shown, if one is. */
    shown: null as string | null,
    /** What waits or loads. */
    running: null as { more: boolean; stop: () => void } | null,
    /** The request that failed last: `more` for a further page. */
    failed: null as { more: boolean } | null,
  }).current;

  const stop = useStableCallback(() => {
    now.running?.stop();
    now.running = null;
  });

  const show = useStableCallback((key: string, answer: Answer<Item>) => {
    now.shown = key;
    setState({ ...answer, status: "ready", error: undefined });
  });

  const send = useStableCallback((more: boolean) => {
    const { key } = now;
    const before = more ? now.answers.get(key) : undefined;
    const controller = new AbortController();
    now.running = { more, stop: () => controller.abort() };
    now.failed = null;
    if (!more) now.shown = null;
    setState((last) => ({
      status: more ? "loading-more" : "loading",
      error: undefined,
      items: more || keepPrevious ? last.items : [],
      cursor: more ? last.cursor : null,
    }));
    // In a promise's function, so that a `load` that throws at once counts as a failure too.
    new Promise<AsyncOptionsPage<Item>>((resolve) =>
      resolve(load({ query: key, cursor: before?.cursor ?? undefined, signal: controller.signal })),
    ).then(
      ({ items, cursor }) => {
        // Its own signal says whether the answer still counts, heeded or not.
        if (controller.signal.aborted) return;
        now.running = null;
        if (!cache) now.answers.clear();
        const answer = {
          items: before ? [...before.items, ...items] : items,
          cursor: cursor || null,
        };
        now.answers.set(key, answer);
        show(key, answer);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        now.running = null;
        now.failed = { more };
        // The items of another query would pass for the answer to this one.
        setState((last) => ({
          ...(more ? last : { items: [], cursor: null }),
          status: "error",
          error,
        }));
      },
    );
  });

  /** Shows the items of the current query, from what is known or from the server. */
  const ask = useStableCallback((wait: number) => {
    stop();
    now.failed = null;
    const { key } = now;
    const known = key === "" && initialItems ? { items: initialItems, cursor: null } : undefined;
    const answer = known ?? (cache ? now.answers.get(key) : undefined);
    if (answer) {
      show(key, answer);
    } else if (key.length < minLength) {
      now.shown = null;
      setState({ items: [], cursor: null, status: "idle", error: undefined });
    } else if (wait > 0) {
      const timer = setTimeout(() => send(false), wait);
      now.running = { more: false, stop: () => clearTimeout(timer) };
      now.shown = null;
      setState((last) => ({
        items: keepPrevious ? last.items : [],
        cursor: null,
        status: "waiting",
        error: undefined,
      }));
    } else {
      send(false);
    }
  });

  const setQuery = useCallback(
    (text: string, details?: { reason: string }) => {
      setText(text);
      const key = text.trim();
      const { reason = "input-change" } = details ?? {};
      if (key === now.key && (now.running || now.shown === key)) return;
      now.key = key;
      // Text that a choice has written isn't a search. What it would find comes when the list opens.
      if (reason === "input-change" || (now.open && reason !== "item-press")) ask(delay);
      else {
        stop();
        now.failed = null;
        // The items stay while the list fades out. What was said of them isn't true of this text.
        setState(({ items }) => ({ items, cursor: null, status: "idle", error: undefined }));
      }
    },
    [ask, stop, delay, now],
  );

  const onOpenChange = useCallback(
    (open: boolean) => {
      now.open = open;
      if (open && !now.running && now.shown !== now.key) ask(0);
    },
    [ask, now],
  );

  const loadMore = useCallback(() => {
    // Not after an error: a list that asks for more whenever its end is in view would never stop.
    if (now.running || now.shown !== now.key || !now.answers.get(now.key)?.cursor) return;
    send(true);
  }, [send, now]);

  const retry = useCallback(() => {
    if (now.failed) send(now.failed.more);
  }, [send, now]);

  useEffect(() => {
    // React may take the effects away and bring them back, with the state as it was.
    const { running } = now;
    if (running) send(running.more);
    return () => now.running?.stop();
  }, [send, now]);

  const { status, items, error } = state;
  const hasMore = state.cursor !== null;
  const slow = useSteadyPending(status === "loading" || status === "loading-more", {
    delay: 300,
    minimum: 0,
  });
  const words = { ...englishLabels, ...labels };
  let statusText = "";
  if (slow) statusText = words.loading;
  else if (status === "ready") statusText = words.results(items.length, hasMore);
  else if (status === "error") statusText = words.error;

  return {
    items,
    status,
    error,
    hasMore,
    loadMore,
    retry,
    query,
    setQuery,
    onOpenChange,
    statusText,
  };
}
