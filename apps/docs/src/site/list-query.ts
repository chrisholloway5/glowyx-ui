"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** What is typed and chosen over a list. */
export interface ListQuery {
  q: string;
  /** By name, only what is set: { kind: "pricing" }. */
  values: Readonly<Record<string, string>>;
  /** How many are shown. 0: as many as at first. */
  shown: number;
}

const EMPTY: ListQuery = { q: "", values: {}, shown: 0 };

/** Where an entry of the browser's history keeps what isn't in its address. */
const KEY = "glowyxList";
interface Kept {
  shown: number;
  /** How far the page was scrolled. */
  top: number;
}

/** Browsers slow down a page that changes its address more often than about three times a second. */
const WRITE_AFTER = 350;
const RESTORE_FOR = 3000;

function keptState(): Kept | undefined {
  const kept = (history.state as Record<string, unknown> | null)?.[KEY] as
    | Partial<Kept>
    | undefined;
  return typeof kept?.shown === "number" && typeof kept.top === "number"
    ? { shown: kept.shown, top: kept.top }
    : undefined;
}

function readQuery(names: readonly string[]): ListQuery {
  const params = new URLSearchParams(location.search);
  const values = names.flatMap((name) => {
    const value = params.get(name)?.trim();
    return value ? [[name, value]] : [];
  });
  return {
    q: params.get("q") ?? "",
    values: Object.fromEntries(values),
    shown: keptState()?.shown ?? 0,
  };
}

/** The address with this query in it. Parameters of others stay. */
function addressOf({ q, values }: ListQuery, names: readonly string[]): string {
  const params = new URLSearchParams(location.search);
  for (const [name, value] of [["q", q.trim()], ...names.map((name) => [name, values[name]])]) {
    if (!name) continue;
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}

/**
 * Next.js keeps its own state in the history's entries. A state without it tells its router about the
 * address, and Next.js adds its part again. A state with it goes past the router.
 */
function save(query: ListQuery, address?: string) {
  const { __NA, __PRIVATE_NEXTJS_INTERNALS_TREE, ...others } = (history.state ?? {}) as Record<
    string,
    unknown
  >;
  const kept: Kept = { shown: query.shown, top: Math.round(scrollY) };
  try {
    if (address === undefined) history.replaceState({ ...history.state, [KEY]: kept }, "");
    else history.replaceState({ ...others, [KEY]: kept }, "", address);
  } catch {
    // Too many changes in a short time: the next one brings the address up to date.
  }
}

/** Scrolls there as soon as the page is long enough, unless the visitor scrolls first. */
function goBackTo(top: number): () => void {
  const observer = new ResizeObserver(() => attempt());
  const stop = () => {
    clearTimeout(timer);
    observer.disconnect();
    for (const type of ["wheel", "touchstart", "keydown", "pointerdown"])
      removeEventListener(type, stop);
  };
  const timer = setTimeout(stop, RESTORE_FOR);
  const attempt = () => {
    scrollTo({ top, behavior: "instant" });
    if (Math.abs(scrollY - top) <= 1) stop();
  };
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"])
    addEventListener(type, stop, { passive: true, once: true });
  observer.observe(document.body);
  attempt();
  return stop;
}

/**
 * What is typed and chosen over a list, kept in the page's address: `?q=` for the words and one
 * parameter for each of `names`. Going back to the page brings back the words, the number shown and
 * the place in the list.
 *
 * On the server and in the first render the query is empty. A change is there at once, and in the
 * address a moment later. `values` are merged by name, and an empty one takes the name away. Another
 * word or value shows as many as at first again.
 */
export function useListQuery(
  names: readonly string[],
): readonly [ListQuery, (change: Partial<ListQuery>) => void] {
  const [query, setQuery] = useState(EMPTY);
  const latest = useRef(query);
  /** The end of the address as it was last read or written here. */
  const known = useRef<string>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = useRef<() => void>(undefined);
  const stopGoing = useRef<() => void>(undefined);
  const key = names.join();
  const list = useRef(names);
  list.current = names;

  const read = useCallback((restore: boolean) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    known.current = location.search;
    latest.current = readQuery(list.current);
    setQuery(latest.current);
    const top = restore ? keptState()?.top : undefined;
    stopGoing.current?.();
    if (top) stopGoing.current = goBackTo(top);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: other names, another reading
  useLayoutEffect(() => read(true), [read, key]);

  useEffect(() => {
    const { pathname } = location;
    const here = () => location.pathname === pathname;
    const write = () => {
      if (timer.current === undefined) return;
      clearTimeout(timer.current);
      timer.current = undefined;
      if (!here()) return;
      const address = addressOf(latest.current, list.current);
      const same = address === `${location.pathname}${location.search}${location.hash}`;
      save(latest.current, same ? undefined : address);
      known.current = location.search;
    };
    flush.current = write;

    let resting: ReturnType<typeof setTimeout>;
    const place = () => {
      if (here()) save(latest.current);
    };
    const onScroll = () => {
      clearTimeout(resting);
      resting = setTimeout(place, WRITE_AFTER);
    };
    /** Before a link is followed, or the page is left in another way. */
    const leave = () => {
      write();
      clearTimeout(resting);
      place();
    };
    const back = () => {
      if (here()) read(true);
    };
    /** A link to this same page, with another query, brings no new component and no event of its own. */
    const look = () => {
      if (here() && timer.current === undefined && location.search !== known.current) read(false);
    };

    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("click", leave, true);
    addEventListener("pagehide", leave);
    addEventListener("popstate", back);
    const { navigation } = window as unknown as { navigation?: EventTarget };
    navigation?.addEventListener("currententrychange", look);
    const often = navigation ? undefined : setInterval(look, 500);
    return () => {
      write();
      clearTimeout(resting);
      clearInterval(often);
      stopGoing.current?.();
      removeEventListener("scroll", onScroll);
      removeEventListener("click", leave, true);
      removeEventListener("pagehide", leave);
      removeEventListener("popstate", back);
      navigation?.removeEventListener("currententrychange", look);
    };
  }, [read]);

  const change = useCallback((given: Partial<ListQuery>) => {
    const before = latest.current;
    const values = Object.fromEntries(
      Object.entries({ ...before.values, ...given.values }).filter(([, value]) => value),
    );
    const other = given.q !== undefined || given.values !== undefined;
    latest.current = {
      q: given.q ?? before.q,
      values,
      shown: given.shown ?? (other ? 0 : before.shown),
    };
    setQuery(latest.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush.current?.(), WRITE_AFTER);
  }, []);

  return [query, change];
}
