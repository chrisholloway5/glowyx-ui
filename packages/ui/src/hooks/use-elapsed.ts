"use client";

import { useCallback, useEffect, useState } from "react";
import { epochOf, type InstantLike } from "../lib/time-zone.js";
import { useNow } from "./use-now.js";

export interface UseElapsedOptions {
  /** When it ended. The answer is then exact, no timer runs, and a server has it too. */
  endedAt?: InstantLike | null | undefined;
  /**
   * Whether it still goes on. `false` keeps the time of that moment. Pass `endedAt` as well when you
   * know it: a page that is opened later can't tell when it was. Default `true`.
   */
  running?: boolean | undefined;
}

const read = (moment: InstantLike | null | undefined) => (moment == null ? null : epochOf(moment));

/** What was seen of a run: which one, and when it stopped, once it has. */
interface Seen {
  start: number;
  stop: number | null;
}

/**
 * The milliseconds since `startedAt`, brought up to date at each full second while the work goes on,
 * and the exact length once there is an `endedAt`. `null` before there is a start, and while nobody
 * can know: on a server and until the page is hydrated.
 *
 * It measures from the start each time, so it is right again after the computer has slept. Moments
 * are a Date, milliseconds or an ISO text with its zone. A start that is still to come gives 0.
 */
export function useElapsed(
  startedAt: InstantLike | null | undefined,
  { endedAt, running = true }: UseElapsedOptions = {},
): number | null {
  const start = read(startedAt);
  const end = read(endedAt);
  const goesOn = start !== null && end === null && running;

  // On the full seconds of this run, not of the clock: a figure would now and then be left out.
  const every = useCallback(
    (now: number) => {
      const passed = now - (start ?? now);
      return passed < 0 ? 1000 - passed : 1000 - (passed % 1000);
    },
    [start],
  );
  const now = useNow({ every, paused: !goesOn });

  const [seen, setSeen] = useState<Seen | null>(null);
  // Not while the page is hydrated: React 18 would read the clock in the render that follows.
  if (goesOn && now !== null && (seen?.start !== start || seen.stop !== null)) {
    setSeen({ start, stop: null });
  }
  useEffect(() => {
    if (!goesOn) return;
    // The last tick may be long ago, in a hidden tab.
    return () => setSeen((last) => (last?.start === start ? { start, stop: Date.now() } : last));
  }, [goesOn, start]);

  if (start === null) return null;
  if (end !== null) return Math.max(0, end - start);
  if (now === null || (!running && seen?.start !== start)) return null;
  return Math.max(0, (running ? now : (seen?.stop ?? now)) - start);
}
