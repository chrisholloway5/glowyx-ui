"use client";

import { useReducer, useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface UseDebouncedValueOptions<T> {
  /**
   * Takes the newest value over at least this often while it keeps changing, in milliseconds. Without
   * it, a value that never rests never arrives.
   */
  maxWait?: number | undefined;
  /**
   * Whether two values are the same, for objects and lists that are made anew in each render.
   * Default `Object.is`.
   */
  isEqual?: ((a: T, b: T) => boolean) | undefined;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;
/** After so many equal objects in a row nobody meant them to be different. */
const SUSPICIOUS = 20;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // Without a bundler there is no `process`, and nobody is developing.
    return false;
  }
}

function sameInside(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const one = Object.entries(a);
  const other = new Map(Object.entries(b));
  return (
    // Two dates or two maps have no entries, and may differ all the same.
    Object.getPrototypeOf(a) === Object.getPrototypeOf(b) &&
    (Array.isArray(a) || Object.getPrototypeOf(a) === Object.prototype) &&
    one.length === other.size &&
    one.every(([key, value]) => other.has(key) && Object.is(value, other.get(key)))
  );
}

/**
 * `value`, once it hasn't changed for `delay` milliseconds. Give `delay` a function to wait for some
 * values and not for others; one with a delay of 0 is taken over in the same render.
 */
export function useDebouncedValue<T>(
  value: T,
  delay: number | ((value: T) => number),
  { maxWait = Number.POSITIVE_INFINITY, isEqual = Object.is }: UseDebouncedValueOptions<T> = {},
): T {
  const [, render] = useReducer((count: number) => count + 1, 0);
  // Not in state: a value taken over without a wait would need a second render for each change, and
  // an object made in the render would never stop asking for one.
  const kept = useRef({
    /** The answer. */
    settled: value,
    /** The value that waits, since when it does, and since when any does. */
    next: value,
    changed: 0,
    since: 0,
    /** When the timer runs out. */
    due: 0,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    lookalikes: 0,
  }).current;

  const wait = typeof delay === "function" ? delay(value) : delay;
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const back = isEqual(value, kept.settled);
  const atOnce = !back && !(wait > 0);

  // After every render, since a new delay or maxWait counts for the change in progress too.
  useIsomorphicLayoutEffect(() => {
    if (back || atOnce) {
      clearTimeout(kept.timer);
      kept.timer = undefined;
      if (atOnce) kept.settled = value;
      return;
    }
    const now = performance.now();
    const changes = !isEqual(value, kept.next);
    if (kept.timer === undefined) kept.since = now;
    if (kept.timer === undefined || changes) kept.changed = now;
    if (isDevelopment()) {
      kept.lookalikes = changes && sameInside(value, kept.next) ? kept.lookalikes + 1 : 0;
      if (kept.lookalikes === SUSPICIOUS) {
        console.warn(
          "Glowyx UI: useDebouncedValue gets a new but equal object in every render, so its wait starts again each time. Pass isEqual, or keep the object with useMemo.",
        );
      }
    }
    kept.next = value;

    const due = Math.min(kept.changed + wait, kept.since + (maxWait >= 0 ? maxWait : Infinity));
    if (kept.timer !== undefined && due === kept.due) return;
    clearTimeout(kept.timer);
    kept.due = due;
    kept.timer = setTimeout(
      () => {
        kept.timer = undefined;
        kept.settled = kept.next;
        render();
      },
      Math.min(Math.max(0, due - now), LONGEST),
    );
  });

  useIsomorphicLayoutEffect(
    () => () => {
      clearTimeout(kept.timer);
      kept.timer = undefined;
    },
    // eslint-disable-next-line -- it wants what an earlier render or an event left there
    [kept],
  );

  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  return atOnce ? value : kept.settled;
}
