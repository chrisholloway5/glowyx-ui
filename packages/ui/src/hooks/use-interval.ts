"use client";

import { useEffect, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseIntervalOptions {
  /** Also call once at the start, and whenever a stopped interval starts again. Default `false`. */
  immediate?: boolean | undefined;
  /**
   * `"pause"` rests while the tab is hidden, and calls at once on the way back if a turn was missed.
   * Default `"run"`.
   */
  whenHidden?: "run" | "pause" | undefined;
}

/** The longest a browser's timer waits. A longer one would run out at once. */
const LONGEST = 2 ** 31 - 1;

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

const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | undefined)?.then === "function";

/** Calls `callback` turn after turn. Knows when the next one is due, and never runs two at once. */
function pace(callback: () => unknown) {
  let delay = 0;
  let rests = false;
  let active = false;
  /** While a promise of the last call is open, also if the interval has stopped since. */
  let busy = false;
  /** The call at the start is still to come. */
  let owed = false;
  let due = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function arm(): void {
    clearTimeout(timer);
    if (!active || busy || (rests && document.visibilityState === "hidden")) return;
    const wait = Math.max(0, Math.ceil(due - performance.now()));
    timer = setTimeout(turn, Math.min(wait, LONGEST));
  }

  function turn(): void {
    const now = performance.now();
    if (now < due) {
      arm();
      return;
    }
    due = now + delay;
    owed = false;
    busy = true;
    let answer: unknown;
    // Without a catch: the error reaches the console, and the next turn comes all the same.
    try {
      answer = callback();
    } finally {
      if (!isPromise(answer)) {
        busy = false;
        arm();
      }
    }
    if (!isPromise(answer)) return;
    Promise.resolve(answer).finally(() => {
      busy = false;
      const end = performance.now();
      if (due <= end && !owed) due = end + delay;
      arm();
    });
  }

  return {
    arm,
    start(immediate: boolean): void {
      active = true;
      owed = immediate;
      due = performance.now() + (immediate ? 0 : delay);
      arm();
    },
    stop(): void {
      active = false;
      clearTimeout(timer);
    },
    setDelay(next: number): void {
      delay = next;
      if (!owed) due = performance.now() + delay;
      arm();
    },
    setRests(next: boolean): void {
      rests = next;
      arm();
    },
  };
}

/**
 * Calls `callback` every `delay` milliseconds; `null` stops it. The newest callback runs, without
 * starting the time anew, and if it returns a promise, the next call waits for that.
 *
 * It isn't a clock: browsers slow it down in hidden tabs, and a sleeping computer skips turns.
 */
export function useInterval(
  callback: () => unknown,
  delay: number | null,
  { immediate = false, whenHidden = "run" }: UseIntervalOptions = {},
): void {
  const latest = useStableCallback(callback);
  const [own] = useState(() => pace(latest));
  const usable = delay !== null && delay > 0;

  useEffect(() => {
    if (isDevelopment() && delay !== null && !usable) {
      console.warn(
        `Glowyx UI: useInterval got a delay of ${delay}, which would never rest. It stands still; pass null to stop it.`,
      );
    }
  }, [delay, usable]);

  useEffect(() => {
    if (usable) own.setDelay(delay);
  }, [own, usable, delay]);

  useEffect(() => {
    own.setRests(whenHidden === "pause");
    if (whenHidden !== "pause") return;
    document.addEventListener("visibilitychange", own.arm);
    return () => document.removeEventListener("visibilitychange", own.arm);
  }, [own, whenHidden]);

  const start = useStableCallback(() => own.start(immediate));
  useEffect(() => {
    if (!usable) return;
    start();
    return own.stop;
  }, [own, usable, start]);
}
