"use client";

import { useEffect, useInsertionEffect, useRef, useState } from "react";
import type { RateLimited } from "../lib/rate-limit.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

type Run<Args extends unknown[]> = (...args: Args) => void;

interface Rules<Args extends unknown[]> {
  /** Makes the limiter, by `debounce` or `throttle`. */
  limit: (run: Run<Args>) => RateLimited<Args>;
  /** The options in `limit` as text. Another text makes another limiter. */
  key: string;
  /** How long a call holds back the next one, in milliseconds. */
  pause: number;
  /** The longest a call may wait while others keep coming, in milliseconds. */
  most: number;
  leading: boolean;
  /** What becomes of a waiting call when the component goes. */
  onUnmount: "cancel" | "flush";
  /** Holds nothing back while the page is hidden, which draws no frames. */
  freeWhenHidden?: boolean | undefined;
}

/** One function for good, whose limiter can be changed for another. */
function changeable<Args extends unknown[]>(run: Run<Args>, first: Rules<Args>) {
  let { freeWhenHidden } = first;
  let gone = false;
  let muted = false;
  let held: Args | undefined;
  /** When it was last called, or last ran. */
  let last = Number.NEGATIVE_INFINITY;
  /** Since when a call waits. */
  let since = 0;

  const speak = (...args: Args) => {
    if (muted) return;
    held = undefined;
    last = Date.now();
    run(...args);
  };
  let limiter = first.limit(speak);

  const limited = (...args: Args) => {
    if (gone) return;
    held = args;
    last = Date.now();
    if (!limiter.isPending()) since = last;
    limiter(...args);
    if (freeWhenHidden && document.visibilityState === "hidden") limiter.flush();
  };

  return {
    limited: Object.assign(limited, {
      cancel() {
        held = undefined;
        limiter.cancel();
      },
      flush: () => limiter.flush(),
      isPending: () => limiter.isPending(),
    }) as RateLimited<Args>,
    setGone(now: boolean) {
      gone = now;
    },
    change(rules: Rules<Args>) {
      const waiting = limiter.isPending() ? held : undefined;
      // The new limiter counts from now on. If the time changes with each call, that would never end.
      const overdue = Date.now() - since >= rules.most;
      limiter.cancel();
      limiter = rules.limit(speak);
      freeWhenHidden = rules.freeWhenHidden;
      // The new one has to hear that calls are under way, or it would let the next one through at
      // once: an interval that is worked out in the render would then hold nothing back.
      muted = true;
      if (rules.leading && (waiting || Date.now() - last < rules.pause)) {
        limiter(...((waiting ?? []) as Args));
      }
      if (waiting && !overdue) limiter(...waiting);
      muted = false;
      // Overdue, or the new rules hold nothing: a call that waited isn't lost by that.
      if (waiting && !limiter.isPending()) speak(...waiting);
    },
  };
}

/** What useDebouncedCallback and useThrottledCallback share: all but the limit itself. */
export function useRateLimited<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  rules: Rules<Args>,
): RateLimited<Args> {
  const { key, onUnmount, freeWhenHidden } = rules;
  const run = useStableCallback(callback);
  const [own] = useState(() => changeable<Args>(run, rules));

  // This kind of effect isn't taken back and forth by StrictMode, so it tells a real end from a trial.
  useInsertionEffect(() => {
    own.setGone(false);
    return () => own.setGone(true);
  }, [own]);

  const usedKey = useRef(key);
  useIsomorphicLayoutEffect(() => {
    if (usedKey.current === key) return;
    usedKey.current = key;
    own.change(rules);
  });

  const ending = useRef(onUnmount);
  useEffect(() => {
    ending.current = onUnmount;
  }, [onUnmount]);
  useEffect(
    () => () => {
      if (ending.current === "flush") own.limited.flush();
      own.limited.cancel();
    },
    [own],
  );

  // A tab that is closed unmounts nothing.
  const flushHidden = onUnmount === "flush" || freeWhenHidden;
  useEffect(() => {
    if (!flushHidden) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") own.limited.flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", own.limited.flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", own.limited.flush);
    };
  }, [own, flushHidden]);

  return own.limited;
}
