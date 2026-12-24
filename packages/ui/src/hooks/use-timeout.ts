"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseTimeoutReturn {
  /** Begins, or begins again, with the hook's `delay` or with one of its own, in milliseconds. */
  start: (delay?: number) => void;
  /** Ends it without a call. */
  clear: () => void;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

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

function createTimer(run: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let gone = false;

  const clear = () => clearTimeout(timer);
  /** Waits in pieces that the browser can count. */
  function wait(rest: number) {
    timer = setTimeout(
      () => (rest > LONGEST ? wait(rest - LONGEST) : run()),
      Math.min(rest, LONGEST),
    );
  }

  return {
    clear,
    start(delay: number) {
      clear();
      if (Number.isNaN(delay)) warn("useTimeout got NaN for a delay, so nothing runs.");
      else if (!gone) wait(Math.max(0, delay));
    },
    /** The component is there. Returns what ends the timer for good. */
    mount() {
      gone = false;
      return () => {
        gone = true;
        clear();
      };
    },
  };
}

/**
 * Runs `callback` once after `delay` milliseconds, unless the component goes away first. The time
 * begins on mounting and anew with another `delay`, not with a render; with `null` nothing runs until
 * `start` is called. There is one timer: a second start takes the place of the first.
 */
export function useTimeout(callback: () => void, delay: number | null): UseTimeoutReturn {
  const run = useStableCallback(callback);
  const [timer] = useState(() => createTimer(run));

  // An answer that comes too late may still call start. Not in an ordinary effect: StrictMode ends
  // those once in between, and a start in a layout effect would be lost.
  useInsertionEffect(() => timer.mount(), [timer]);

  useEffect(() => {
    if (delay !== null) timer.start(delay);
    return timer.clear;
  }, [timer, delay]);

  const start = useStableCallback((own?: number) => {
    const time = own ?? delay;
    if (time === null) warn("useTimeout has no delay: pass one to start, as in start(2000).");
    else timer.start(time);
  });

  return { start, clear: timer.clear };
}
