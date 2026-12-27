"use client";

import { useEffect, useInsertionEffect, useMemo, useState } from "react";
import type { LoadStatus } from "./use-load.js";

export interface LoadPagesRequest {
  /** Where the page starts: what the page before gave back. `undefined` for the first one. */
  cursor: string | undefined;
  /** Aborted when nobody waits for the answer any more. Hand it to `fetch`. */
  signal: AbortSignal;
}

export interface LoadedPage<Item> {
  items: readonly Item[];
  /** Where the next page starts. Left out, `null` or empty when this is the last one. */
  cursor?: string | null | undefined;
}

export interface UseLoadPagesOptions<Item> {
  /** What tells two entries apart, so that none stands twice. */
  getId: (item: Item) => string;
  /** A first page that is there already, such as from a server. It is then not loaded. */
  initial?: LoadedPage<Item> | undefined;
}

export interface UseLoadPagesReturn<Item> {
  /** The entries of all pages so far. */
  items: Item[];
  /** `loading` is the first page, at the start and after `reload`. */
  status: LoadStatus;
  /** Whether a further page is on its way. */
  loadingMore: boolean;
  /** Whether there is a further page. Also `true` when the first one failed. */
  hasMore: boolean;
  /** What `load` threw, while `status` is `error`. */
  error: unknown;
  /** Loads the next page. After a failed one it tries that again. Resolves when it has ended. */
  loadMore: () => Promise<void>;
  /** Sends again what failed. */
  retry: () => void;
  /** Loads from the start, and keeps the old entries until the first new page is there. */
  reload: () => Promise<void>;
  /** Puts entries on top. One that is in the list moves there. */
  prepend: (items: readonly Item[]) => void;
  /** Changes one entry, by the fields to replace or by a function. */
  update: (id: string, patch: Partial<Item> | ((item: Item) => Item)) => void;
  /** Takes one entry out. A page that is on its way doesn't bring it back. */
  remove: (id: string) => void;
}

/** Empty pages in a row that are passed over before the reader is asked. */
const EMPTY = 5;

type Kind = "first" | "more";

interface Shown<Item> {
  key: string | null;
  items: Item[];
  status: LoadStatus;
  loadingMore: boolean;
  hasMore: boolean;
  error: unknown;
}

interface Given<Item> {
  load: (request: LoadPagesRequest) => Promise<LoadedPage<Item>>;
  getId: (item: Item) => string;
}

function starting<Item>(key: string | null, initial?: LoadedPage<Item>): Shown<Item> {
  const status = key === null ? "idle" : initial ? "success" : "loading";
  return {
    key,
    items: initial ? [...initial.items] : [],
    status,
    loadingMore: false,
    hasMore: !!initial?.cursor,
    error: undefined,
  };
}

function createPages<Item>(
  setShown: (shown: Shown<Item>) => void,
  firstKey: string | null,
  initial: LoadedPage<Item> | undefined,
) {
  let given: Given<Item>;
  let key = firstKey;
  let items = starting(firstKey, initial).items;
  let cursor = initial?.cursor || undefined;
  let running: { kind: Kind; controller: AbortController; done: Promise<void> } | undefined;
  let failed: { kind: Kind; error: unknown } | undefined;
  let opened = false;
  let gone = false;
  /** What was taken out, and what was put on top, since the list was last begun. */
  let removed = new Set<string>();
  let added: Item[] = [];

  const publish = () => {
    let status: LoadStatus = "success";
    if (running?.kind === "first") status = "loading";
    else if (failed) status = "error";
    setShown({
      key,
      items,
      status: key === null ? "idle" : status,
      loadingMore: running?.kind === "more",
      // Nobody knows yet, and Load More would say that this was all.
      hasMore: !!cursor || failed?.kind === "first",
      error: failed?.error,
    });
  };

  /** Each id once, at its first place, with what came last. */
  const unique = (list: Iterable<Item>) => {
    const byId = new Map<string, Item>();
    for (const item of list) byId.set(given.getId(item), item);
    for (const id of removed) byId.delete(id);
    return [...byId.values()];
  };

  const onTop = (top: readonly Item[], rest: Item[]) => {
    const ids = new Set(top.map(given.getId));
    return [...unique(top), ...rest.filter((item) => !ids.has(given.getId(item)))];
  };

  const run = (kind: Kind): Promise<void> => {
    if (gone || key === null) return Promise.resolve();
    running?.controller.abort();
    const controller = new AbortController();
    const { signal } = controller;
    const { load } = given;
    let done = () => {};
    const mine = {
      kind,
      controller,
      done: new Promise<void>((resolve) => {
        done = resolve;
      }),
    };
    signal.addEventListener("abort", () => done());
    running = mine;
    failed = undefined;
    if (kind === "first") {
      removed = new Set();
      added = [];
    }
    publish();
    const pages = async () => {
      let from = kind === "first" ? undefined : cursor;
      const found: Item[] = [];
      for (let empty = 0; ; empty += 1) {
        const page = await load({ cursor: from, signal });
        if (signal.aborted) return;
        const before = unique(kind === "first" ? found : items.concat(found)).length;
        found.push(...page.items);
        from = page.cursor || undefined;
        const after = unique(kind === "first" ? found : items.concat(found)).length;
        if (after > before || !from || empty === EMPTY) break;
      }
      items = kind === "first" ? onTop(added, unique(found)) : unique(items.concat(found));
      cursor = from;
    };
    pages()
      .catch((error: unknown) => {
        if (!signal.aborted) failed = { kind, error };
      })
      .then(() => {
        if (signal.aborted) return;
        running = undefined;
        publish();
        done();
      });
    return mine.done;
  };

  return {
    use(next: Given<Item>) {
      given = next;
    },
    open(next: string | null) {
      gone = false;
      if (opened && next === key) {
        // React took the effect away and brought it back.
        if (running) void run(running.kind);
        return;
      }
      const same = !opened && next === key && initial !== undefined;
      opened = true;
      if (same) return;
      running?.controller.abort();
      running = undefined;
      failed = undefined;
      key = next;
      items = [];
      cursor = undefined;
      if (next === null) publish();
      else void run("first");
    },
    close() {
      gone = true;
      running?.controller.abort();
    },
    loadMore(of: string | null): Promise<void> {
      if (of !== key) return Promise.resolve();
      if (running) return running.done;
      if (failed) return run(failed.kind);
      return cursor ? run("more") : Promise.resolve();
    },
    retry(of: string | null) {
      if (of === key && failed) void run(failed.kind);
    },
    reload: (of: string | null) => (of === key ? run("first") : Promise.resolve()),
    change(of: string | null, edit: () => Item[]) {
      if (gone || of !== key || key === null) return;
      items = edit();
      publish();
    },
    prepend(of: string | null, top: readonly Item[]) {
      this.change(of, () => {
        for (const item of top) removed.delete(given.getId(item));
        added = [...top, ...added];
        return onTop(top, items);
      });
    },
    update(of: string | null, id: string, patch: Partial<Item> | ((item: Item) => Item)) {
      this.change(of, () =>
        items.map((item) => {
          if (given.getId(item) !== id) return item;
          return typeof patch === "function" ? patch(item) : { ...item, ...patch };
        }),
      );
    },
    remove(of: string | null, id: string) {
      this.change(of, () => {
        removed.add(id);
        added = added.filter((item) => given.getId(item) !== id);
        return items.filter((item) => given.getId(item) !== id);
      });
    },
  };
}

/**
 * A long list from a server, page by page: no entry twice, an end, and another try after a fault.
 * Only a new `key` begins it anew, not a new `load`. It doesn't watch the scrolling: hand `loadMore`
 * to Load More or a button.
 */
export function useLoadPages<Item>(
  key: string | null,
  load: (request: LoadPagesRequest) => Promise<LoadedPage<Item>>,
  { getId, initial }: UseLoadPagesOptions<Item>,
): UseLoadPagesReturn<Item> {
  const [first] = useState(() => ({ key, initial }));
  const [shown, setShown] = useState(() => starting(key, initial));
  const [pages] = useState(() => createPages<Item>(setShown, first.key, first.initial));
  useInsertionEffect(() => pages.use({ load, getId }));

  useEffect(() => {
    pages.open(key);
    return () => pages.close();
  }, [pages, key]);

  // Each is bound to the list of this key, so that an answer that comes late changes no other one.
  const does = useMemo(
    () => ({
      loadMore: () => pages.loadMore(key),
      retry: () => pages.retry(key),
      reload: () => pages.reload(key),
      prepend: (items: readonly Item[]) => pages.prepend(key, items),
      update: (id: string, patch: Partial<Item> | ((item: Item) => Item)) =>
        pages.update(key, id, patch),
      remove: (id: string) => pages.remove(key, id),
    }),
    [pages, key],
  );

  // Before the effect has run, the list of the key before is not the answer to this one.
  const now = shown.key === key ? shown : starting<Item>(key);
  const { items, status, loadingMore, hasMore, error } = now;
  return { items, status, loadingMore, hasMore, error, ...does };
}
