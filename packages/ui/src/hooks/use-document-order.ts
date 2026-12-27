"use client";

import {
  Children,
  createContext,
  createElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefCallback,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface DocumentOrderProps {
  children?: ReactNode | undefined;
  /**
   * The kinds of things it counts, such as `["note"]`. Others belong to the DocumentOrder around it.
   * Default: all kinds.
   */
  kinds?: readonly string[] | undefined;
}

export interface UseDocumentOrderOptions<Data = unknown> {
  /** What is counted: each kind has numbers of its own. Any word, such as `"note"` or `"figure"`. */
  kind: string;
  /** What others find it by. Two with one id count as one. Default: an id from React's `useId`. */
  id?: string | undefined;
  /** What others get to know of it, such as a title for a list of figures. */
  data?: Data | undefined;
}

export interface UseDocumentOrderReturn {
  /** Goes on the element whose place in the page counts. */
  ref: RefCallback<Element>;
  /** Its place among those of its kind, from 0. */
  index: number;
  /** The id it was given, or one from `useId`. */
  id: string;
}

export interface OrderedItem<Data = unknown> {
  id: string;
  index: number;
  data: Data | undefined;
}

export interface OrderLookup<Data = unknown> {
  /** The item with this id, or `undefined` while there is none. */
  get: (id: string) => OrderedItem<Data> | undefined;
  /** All items of the kind, in the order of the page. */
  items: readonly OrderedItem<Data>[];
}

/** One use of the hook that has its element in the page. */
interface Entry {
  kind: string;
  id: string;
  element: Element;
  data: unknown;
}

interface Store {
  /** The place of an item: the one it has, or the one it will probably get. */
  indexOf: (kind: string, id: string, data: unknown) => number;
  lookup: (kind: string) => OrderLookup;
  add: (entry: Entry) => void;
  remove: (entry: Entry) => void;
  /** Asks for a new count of a kind. */
  mark: (kind: string) => void;
  /** Hears that an order or some data has changed. */
  subscribe: (listener: () => void) => () => void;
  /** Counts anew if anything came or went. */
  settle: () => void;
  /** From now on `ask` is called when there is something to settle. Returns what ends that. */
  wake: (ask: () => void) => () => void;
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: ${message}`);
}

/** Things of one kind in their order. New ones are only ever put at the end. */
interface Row {
  items: OrderedItem[];
  byId: Map<string, OrderedItem>;
}

const makeRow = (): Row => ({ items: [], byId: new Map() });

function append({ items, byId }: Row, id: string, data: unknown): OrderedItem {
  const item = { id, index: items.length, data };
  items.push(item);
  byId.set(id, item);
  return item;
}

/**
 * What stands in a row now, whatever is put behind it later. A server asks for this at each thing that it
 * renders, so nothing is copied until somebody wants the items.
 */
function lookupIn({ items, byId }: Row): OrderLookup {
  const count = items.length;
  let own: readonly OrderedItem[] | undefined;
  return {
    get items() {
      own ??= items.slice(0, count);
      return own;
    },
    get: (id) => {
      const item = byId.get(id);
      return item && item.index < count ? item : undefined;
    },
  };
}

const nothing = lookupIn(makeRow());

const isBefore = (a: Entry, b: Entry) =>
  (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** Equal, or objects with equal values: data is mostly written in place, so new at each render. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const [first, second] = [Object.entries(a), Object.entries(b)];
  const other = b as Record<string, unknown>;
  return (
    first.length === second.length &&
    first.every(([key, value]) => key in other && Object.is(value, other[key]))
  );
}

function createStore(): Store {
  /** In the order of rendering, by kind: all that a server knows. Later it holds those still to come. */
  const claims = new Map<string, Row>();
  const claimed = new Map<string, OrderLookup>();
  const entries = new Map<string, Entry[]>();
  const settled = new Map<string, OrderLookup>();
  const changed = new Set<string>();
  const listeners = new Set<() => void>();
  const warned = new Set<string>();
  let ask: (() => void) | undefined;
  let observer: MutationObserver | undefined;

  const mark = (kind: string) => {
    changed.add(kind);
    ask?.();
  };

  const settle = () => {
    if (changed.size === 0) return;
    for (const kind of changed) {
      const list = entries.get(kind) ?? [];
      // Mostly they are in order already, and looking costs less than sorting.
      if (list.some((entry, i) => i > 0 && !isBefore(list[i - 1] as Entry, entry))) {
        list.sort((a, b) => (a.element === b.element ? 0 : isBefore(a, b) ? -1 : 1));
      }
      const facts = new Map<string, unknown>();
      for (const { id, data } of list) {
        if (!facts.has(id)) facts.set(id, data);
        else if (!warned.has(`${kind} ${id}`)) {
          warned.add(`${kind} ${id}`);
          warn(
            `two things of the kind "${kind}" have the id "${id}". They get one number, that of the first.`,
          );
        }
      }
      const before = settled.get(kind)?.items ?? [];
      const next = [...facts];
      const isNew =
        before.length !== next.length ||
        next.some(([id, fact], i) => before[i]?.id !== id || !same(before[i]?.data, fact));
      if (!isNew) continue;
      const row = makeRow();
      for (const [id, fact] of next) append(row, id, fact);
      settled.set(kind, lookupIn(row));
    }
    changed.clear();
    claims.clear();
    for (const listener of [...listeners]) listener();
  };

  /**
   * What is moved in the page keeps its element, and a component that is memoized hears nothing of it.
   * This runs before the browser paints.
   */
  const watch = () => {
    const [first] = [...entries.values()].flat();
    if (observer || !first || typeof MutationObserver === "undefined") return;
    observer = new MutationObserver((records) => {
      const moved = records.some(({ removedNodes }) =>
        [...removedNodes].some((node) => node.nodeType === 1 && node.isConnected),
      );
      if (!moved) return;
      for (const kind of entries.keys()) changed.add(kind);
      flushSync(settle);
    });
    observer.observe(first.element.getRootNode(), { childList: true, subtree: true });
  };

  return {
    indexOf(kind, id, data) {
      const now = settled.get(kind);
      const known = now?.get(id);
      if (known) return known.index;
      const row = claims.get(kind) ?? makeRow();
      claims.set(kind, row);
      // By id, so what is rendered twice, as in Strict Mode, counts once.
      let claim = row.byId.get(id);
      if (!claim) {
        claim = append(row, id, data);
        claimed.delete(kind);
      }
      return (now?.items.length ?? 0) + claim.index;
    },
    lookup(kind) {
      // Once awake, a claim may come from a render that was thrown away.
      if (ask) return settled.get(kind) ?? nothing;
      let list = claimed.get(kind);
      if (!list) {
        const row = claims.get(kind);
        list = row ? lookupIn(row) : nothing;
        claimed.set(kind, list);
      }
      return list;
    },
    add(entry) {
      const list = entries.get(entry.kind);
      if (list) list.push(entry);
      else entries.set(entry.kind, [entry]);
      mark(entry.kind);
    },
    remove(entry) {
      const list = entries.get(entry.kind);
      list?.splice(list.indexOf(entry), 1);
      mark(entry.kind);
    },
    mark,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    settle() {
      settle();
      watch();
    },
    wake(next) {
      ask = next;
      return () => {
        ask = undefined;
        observer?.disconnect();
        observer = undefined;
      };
    },
  };
}

interface Scope {
  store: Store;
  /** The kinds it counts; `null` for all. */
  kinds: readonly string[] | null;
  outer: Scope | null;
}

const ScopeContext = createContext<Scope | null>(null);

function useStore(kind: string, caller: string): Store {
  let scope = useContext(ScopeContext);
  while (scope?.kinds && !scope.kinds.includes(kind)) scope = scope.outer;
  if (!scope) {
    throw new Error(
      `Glowyx UI: ${caller} has no <DocumentOrder> around it that counts the kind "${kind}".`,
    );
  }
  return scope.store;
}

/** Renders again, before the page is painted, when what `read` gives isn't what was rendered. */
function useReading<T>(store: Store, read: () => T): T {
  const value = read();
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  const rendered = useRef({ read, value });
  // Not useSyncExternalStore: it listens only after the paint, and what has just come would show the
  // wrong number for a moment.
  useIsomorphicLayoutEffect(() => {
    rendered.current = { read, value };
    if (read() !== value) renderAgain();
  });
  useIsomorphicLayoutEffect(
    () =>
      store.subscribe(() => {
        const { read, value } = rendered.current;
        if (read() !== value) renderAgain();
      }),
    [store],
  );
  return value;
}

/**
 * A long text from a server component comes in parts. React goes on with what stands behind a part that
 * isn't there yet, and a server, which counts as it draws, would number that first. So it asks for all
 * parts before it begins: React waits here for one that is still to come.
 */
function awaitParts(children: ReactNode): void {
  try {
    Children.forEach(children, (child) => {
      // What has a fallback of its own may come later than the rest.
      if (isValidElement<{ children?: ReactNode }>(child) && child.type !== Suspense) {
        awaitParts(child.props.children);
      }
    });
  } catch (reason) {
    // Anything else is no text, but an object that a component takes as its children.
    if (typeof (reason as PromiseLike<unknown> | null)?.then === "function") throw reason;
  }
}

/**
 * Goes round a text in which things are counted, such as its notes and figures. It draws nothing. One
 * inside another counts anew, or, with `kinds`, only what it names.
 */
export function DocumentOrder({ children, kinds }: DocumentOrderProps): ReactElement {
  // A browser goes by the elements in the page.
  if (typeof document === "undefined") awaitParts(children);
  const [store] = useState(createStore);
  const outer = useContext(ScopeContext);
  // As a text, since an array written in place is a new one at every render.
  const names = kinds && JSON.stringify(kinds);
  const scope = useMemo<Scope>(
    () => ({ store, kinds: names === undefined ? null : JSON.parse(names), outer }),
    [store, names, outer],
  );

  // Items that come or go ask this component to render, and its own effect runs after all of theirs. So
  // however many there are, they are counted once, and before the page is painted.
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  useIsomorphicLayoutEffect(() => store.wake(renderAgain), [store]);
  useIsomorphicLayoutEffect(() => store.settle());

  return createElement(ScopeContext.Provider, { value: scope }, children);
}

/**
 * The place of something among all of its kind in the page, from 0. It goes by where the elements
 * stand and not by when they came, so what is put in between has the right number, and those after it too.
 */
export function useDocumentOrder<Data = unknown>({
  kind,
  id: ownId,
  data,
}: UseDocumentOrderOptions<Data>): UseDocumentOrderReturn {
  const madeId = useId();
  const id = ownId ?? madeId;
  const store = useStore(kind, "useDocumentOrder");
  const index = useReading(store, () => store.indexOf(kind, id, data));

  const entry = useRef<Entry | null>(null);
  const latest = useRef(data);
  const ref = useCallback(
    (element: Element | null) => {
      if (entry.current) store.remove(entry.current);
      entry.current = element && { kind, id, element, data: latest.current };
      if (entry.current) store.add(entry.current);
    },
    [store, kind, id],
  );

  useIsomorphicLayoutEffect(() => {
    latest.current = data;
    const now = entry.current;
    if (!now || same(now.data, data)) return;
    now.data = data;
    store.mark(kind);
  });

  useEffect(() => {
    if (entry.current) return;
    warn(
      `useDocumentOrder has no element for a "${kind}", so it isn't counted. Put its ref on one.`,
    );
  }, [kind]);

  return { ref, index, id };
}

/** All things of a kind, for what points at one of them or lists them all. */
export function useOrderLookup<Data = unknown>(kind: string): OrderLookup<Data> {
  const store = useStore(kind, "useOrderLookup");
  return useReading(store, () => store.lookup(kind)) as OrderLookup<Data>;
}
