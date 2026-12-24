"use client";

import { useCallback, useInsertionEffect, useRef } from "react";

/**
 * A function that is the same in every render and runs the newest `callback`, so that it can go into
 * a dependency list, a listener or a memoised child without setting anything off. Without a
 * `callback` it does nothing.
 *
 * Call it in events and effects, never while rendering: the answer would be the one of the last
 * render. In the first render, and on a server, it throws. It still works after the component is
 * gone, so stop timers and requests in your own clean-up.
 */
export function useStableCallback<Args extends unknown[], R>(
  callback: (...args: Args) => R,
): (...args: Args) => R;
export function useStableCallback<Args extends unknown[], R>(
  callback: ((...args: Args) => R) | undefined,
): (...args: Args) => R | undefined;
export function useStableCallback<Args extends unknown[], R>(
  callback: ((...args: Args) => R) | undefined,
): (...args: Args) => R | undefined {
  const latest = useRef<{ callback: typeof callback } | null>(null);

  // Not while rendering, which may be thrown away. Not in a layout effect either: those of the
  // children run first, and would call the old one.
  useInsertionEffect(() => {
    latest.current = { callback };
  }, [callback]);

  return useCallback((...args: Args) => {
    if (!latest.current) {
      throw new Error(
        "Glowyx UI: a function from useStableCallback was called while rendering. Call it in an event or an effect, or call the original function instead.",
      );
    }
    return latest.current.callback?.(...args);
  }, []);
}
