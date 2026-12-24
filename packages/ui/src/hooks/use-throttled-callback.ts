"use client";

import { type RateLimited, throttle } from "../lib/rate-limit.js";
import { useRateLimited } from "./use-rate-limited.js";

export interface UseThrottledCallbackOptions {
  /** Run on the first call. Default `true`. */
  leading?: boolean | undefined;
  /** Run after the last call too, with its arguments. Default `true`. */
  trailing?: boolean | undefined;
  /**
   * What becomes of a waiting call when the component goes: `"cancel"` forgets it, `"flush"` makes it,
   * also when the page is hidden or closed. Default `"cancel"`.
   */
  onUnmount?: "cancel" | "flush" | undefined;
}

/** Roughly how long a frame lasts. */
const FRAME = 16;

/**
 * A function that runs the newest `callback` at most once in `interval` milliseconds, or once for
 * each drawn frame, however often it is called. The last call always arrives. It is the same function
 * in every render, and has `cancel()`, `flush()` and `isPending()`.
 */
export function useThrottledCallback<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  interval: number | "frame",
  { leading = true, trailing = true, onUnmount = "cancel" }: UseThrottledCallbackOptions = {},
): RateLimited<Args> {
  return useRateLimited(callback, {
    limit: (run) => throttle(run, interval, { leading, trailing }),
    key: `${interval} ${leading} ${trailing}`,
    pause: interval === "frame" ? FRAME : interval,
    most: interval === "frame" ? FRAME : interval,
    leading,
    onUnmount,
    freeWhenHidden: interval === "frame",
  });
}
