"use client";

import { useRef } from "react";
import { useStore } from "../lib/use-store.js";

declare const process: { env: { NODE_ENV?: string } };

type SetSharedState<T> = (next: T | ((now: T) => T)) => void;

/**
 * State that several parts of an app share, made with `createSharedState` outside of components. It
 * has no provider and no package of its own, so a component, a router and a socket's handler can all
 * reach the same one.
 */
export interface SharedState<T> {
  /** What the store holds now. */
  get(): T;
  /** Writes a new value, or one made from the value now, and tells every `useSharedState`. */
  set(next: T | ((now: T) => T)): void;
  /** Brings back the value the store was created with. */
  reset(): void;
  /** Adds a listener, and gives the function that takes it away. */
  subscribe(listener: () => void): () => void;
}

const itself = (now: unknown) => now;

/** What each store was created with, for a server and the first render in the browser. */
const firsts = new WeakMap<object, unknown>();

/** A server renders for everybody: what one visitor wrote there, the next one would read. */
const onServer = () => typeof window === "undefined";

function warn(what: string): void {
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `Glowyx UI: ${what} of a shared state was called on a server, where all visitors share it. It does nothing there.`,
    );
  }
}

/**
 * State that several parts of an app share, without a provider: make it with `createSharedState`
 * outside of components and read it here.
 *
 * The second argument chooses the part to read, and the third says when two of those parts count as
 * the same, which keeps a component from rendering again for a part that didn't change. Without the
 * second argument the whole value is read.
 *
 * On a server, and until React has taken the page over, every component gets the value the store was
 * created with, so the pages of two people never mix.
 */
export function useSharedState<T, Part = T>(
  state: SharedState<T>,
  select?: (now: T) => Part,
  same?: ((a: Part, b: Part) => boolean) | undefined,
): [value: Part, set: SetSharedState<T>] {
  // Without a select the part is the whole value, so the answer is the value itself.
  const choose = select ?? (itself as (now: T) => Part);
  const equal = same ?? Object.is;
  const cache = useRef<{ now: T; choose: (now: T) => Part; part: Part } | null>(null);

  // A select that makes a new object at each call would render for ever. So the last answer is kept
  // while value and select are the same, and while `same` says that two answers are. A new select
  // is asked again: it may choose by a prop that has changed.
  const read = (now: T): Part => {
    const last = cache.current;
    if (last && Object.is(last.now, now) && last.choose === choose) return last.part;
    const part = choose(now);
    if (last && equal(last.part, part)) {
      cache.current = { now, choose, part: last.part };
      return last.part;
    }
    cache.current = { now, choose, part };
    return part;
  };

  const value = useStore(
    state.subscribe,
    () => read(state.get()),
    () => read(firsts.get(state) as T),
  );

  return [value, state.set];
}

/**
 * Makes state to share between parts of an app, without a provider. Call it once, at the top of a
 * module, and read it with `useSharedState`.
 *
 * `get`, `set`, `reset` and `subscribe` work without `this`, so they may be passed on as they are.
 * `set` also works outside of React, such as in a socket's handler. On a server it does nothing and
 * warns in development, where the value stays the one the store was created with.
 */
export function createSharedState<T>(initial: T): SharedState<T> {
  const listeners = new Set<() => void>();
  let value = initial;

  const tell = () => {
    // A copy, so that a listener added or taken away while the others are being told breaks nothing.
    for (const listener of [...listeners]) listener();
  };

  const state: SharedState<T> = {
    get: () => value,
    set: (next) => {
      if (onServer()) {
        warn("set");
        return;
      }
      const now = typeof next === "function" ? (next as (now: T) => T)(value) : next;
      // An equal value tells nobody, so a page that writes the same thing twice is told once.
      if (Object.is(now, value)) return;
      value = now;
      tell();
    },
    reset: () => {
      if (onServer()) {
        warn("reset");
        return;
      }
      if (Object.is(value, initial)) return;
      value = initial;
      tell();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };

  firsts.set(state, initial);
  return state;
}
