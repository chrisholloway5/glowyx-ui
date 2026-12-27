"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

export interface UseItemListOptions<T> {
  /**
   * The id of a value. It becomes the entry's key, and `has` and `toggle` compare by it. Without it,
   * keys are made up and values are compared as they are. Default: none.
   */
  getKey?: ((value: T) => string) | undefined;
  /** The most entries that `add` and `toggle` fill the list to. Default: no limit. */
  max?: number | undefined;
}

export interface ItemListEntry<T> {
  /** Stays with the entry while it moves and changes. For React's `key`. */
  key: string;
  value: T;
}

export interface UseItemListReturn<T> {
  items: readonly ItemListEntry<T>[];
  values: readonly T[];
  /** Adds at the end, or before the entry at `at`. `null` if it is full or has this id already. */
  add: (value: T, at?: number) => string | null;
  /** Changes one entry: a part of an object, or a function of the old value. */
  update: (key: string, next: Partial<T> | ((old: T) => T)) => void;
  remove: (key: string) => void;
  /** Moves an entry to the place `to`, counted from 0. Past an end it stops at the end. */
  move: (key: string, to: number) => void;
  /** Removes the value if it is there, else adds it. */
  toggle: (value: T) => void;
  /** Whether the value is in the list of this draw. Another function whenever the list changes. */
  has: (value: T) => boolean;
  clear: () => void;
  /** Back to the first values with their keys, or to `values`. */
  reset: (values?: readonly T[]) => void;
  /** Whether `max` is reached. */
  full: boolean;
}

const isPlain = (value: unknown): value is object => {
  if (typeof value !== "object" || value === null) return false;
  const kind = Object.getPrototypeOf(value);
  return kind === Object.prototype || kind === null;
};

/**
 * A list or a set in state. Each entry has a key that stays, also a value without an id. A given array
 * is never changed, and several calls in one event add up. All functions but `has` stay the same in
 * every draw.
 */
export function useItemList<T>(
  initial: readonly T[] | (() => readonly T[]),
  options: UseItemListOptions<T> = {},
): UseItemListReturn<T> {
  const id = useId();
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const [start] = useState(() => {
    let count = 0;
    const makeKey = () => `${id}${count++}`;
    /** Entries for these values, with the keys that `before` has for them. */
    const enter = (
      values: readonly T[],
      getKey: ((value: T) => string) | undefined,
      before: readonly ItemListEntry<T>[] = [],
    ) => {
      const spare = [...before];
      const used = new Set<string>();
      return values.map((value) => {
        const at = spare.findIndex((entry) => Object.is(entry.value, value));
        let key = at < 0 ? getKey?.(value) : spare.splice(at, 1)[0]?.key;
        if (key === undefined || used.has(key)) key = makeKey();
        used.add(key);
        return { key, value };
      });
    };
    const first = enter(typeof initial === "function" ? initial() : initial, options.getKey);
    return { first, enter, makeKey };
  });
  const [list, setList] = useState<readonly ItemListEntry<T>[]>(start.first);
  // Ahead of the state, so that the second call of an event sees what the first one did.
  const now = useRef(list);

  const [actions] = useState(() => {
    const set = (next: readonly ItemListEntry<T>[]) => {
      now.current = next;
      setList(next);
    };
    const same = (a: T, b: T) => {
      const { getKey } = latest.current;
      return getKey ? getKey(a) === getKey(b) : Object.is(a, b);
    };
    const isFull = () => now.current.length >= (latest.current.max ?? Number.POSITIVE_INFINITY);
    const clamp = (at: number, last: number) => Math.min(Math.max(Math.trunc(at) || 0, 0), last);

    const add = (value: T, at?: number): string | null => {
      const { getKey } = latest.current;
      const list = now.current;
      if (isFull() || (getKey && list.some((entry) => same(entry.value, value)))) return null;
      let key = getKey?.(value);
      if (key === undefined || list.some((entry) => entry.key === key)) key = start.makeKey();
      const next = [...list];
      next.splice(at === undefined ? list.length : clamp(at, list.length), 0, { key, value });
      set(next);
      return key;
    };

    return {
      same,
      add,
      update(key: string, next: Partial<T> | ((old: T) => T)) {
        let changed = false;
        const after = now.current.map((entry) => {
          if (entry.key !== key) return entry;
          const value =
            typeof next === "function"
              ? (next as (old: T) => T)(entry.value)
              : isPlain(next) && isPlain(entry.value)
                ? ({ ...entry.value, ...next } as T)
                : (next as T);
          if (Object.is(value, entry.value)) return entry;
          changed = true;
          return { key, value };
        });
        if (changed) set(after);
      },
      remove(key: string) {
        const after = now.current.filter((entry) => entry.key !== key);
        if (after.length !== now.current.length) set(after);
      },
      move(key: string, to: number) {
        const from = now.current.findIndex((entry) => entry.key === key);
        const place = clamp(to, now.current.length - 1);
        if (from < 0 || from === place) return;
        const after = [...now.current];
        after.splice(place, 0, ...after.splice(from, 1));
        set(after);
      },
      toggle(value: T) {
        const after = now.current.filter((entry) => !same(entry.value, value));
        if (after.length === now.current.length) add(value);
        else set(after);
      },
      clear() {
        if (now.current.length > 0) set([]);
      },
      reset(values?: readonly T[]) {
        set(values ? start.enter(values, latest.current.getKey, now.current) : start.first);
      },
    };
  });

  const { same, ...change } = actions;
  const values = useMemo(() => list.map((entry) => entry.value), [list]);
  // Asked while drawing, so it answers for what is drawn, and tells a memoised part of a change.
  const has = useCallback(
    (value: T) => list.some((entry) => same(entry.value, value)),
    [list, same],
  );
  const full = list.length >= (options.max ?? Number.POSITIVE_INFINITY);

  return { items: list, values, ...change, has, full };
}
