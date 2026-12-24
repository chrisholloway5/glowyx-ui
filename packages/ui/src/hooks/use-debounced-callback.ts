"use client";

import { debounce, type RateLimited } from "../lib/rate-limit.js";
import { useRateLimited } from "./use-rate-limited.js";

export interface UseDebouncedCallbackOptions {
  /** Run on the first call, and hold back those that follow. Default `false`. */
  leading?: boolean | undefined;
  /** Run after the pause, with the arguments of the last call. Default `true`. */
  trailing?: boolean | undefined;
  /** Run at least this often while calls keep coming, in milliseconds. */
  maxWait?: number | undefined;
  /**
   * What becomes of a waiting call when the component goes: `"cancel"` forgets it, `"flush"` makes it,
   * also when the page is hidden or closed. Default `"cancel"`.
   */
  onUnmount?: "cancel" | "flush" | undefined;
}

/**
 * A function that waits for a pause of `delay` milliseconds in its calls, and then runs the newest
 * `callback` once. It is the same function in every render, whatever is passed, and has `cancel()`,
 * `flush()` and `isPending()`.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  delay: number,
  {
    leading = false,
    trailing = true,
    maxWait,
    onUnmount = "cancel",
  }: UseDebouncedCallbackOptions = {},
): RateLimited<Args> {
  return useRateLimited(callback, {
    limit: (run) => debounce(run, delay, { leading, trailing, maxWait }),
    key: `${delay} ${leading} ${trailing} ${maxWait}`,
    pause: delay,
    most: maxWait ?? Number.POSITIVE_INFINITY,
    leading,
    onUnmount,
  });
}
