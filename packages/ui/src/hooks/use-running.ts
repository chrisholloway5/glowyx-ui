"use client";

import { type RefObject, useState } from "react";
import { multiplier } from "../lib/effect-numbers.js";
import { useInView } from "./use-in-view.js";
import { usePageVisible } from "./use-page-visible.js";

/** `true` while an effect should move: on screen, in a visible tab, and not stopped. */
export function useRunning(ref: RefObject<Element | null>, stopped = false): boolean {
  const inView = useInView(ref);
  const visible = usePageVisible();
  return inView && visible && !stopped;
}

/**
 * What `speed` and `paused` come to. `stopped` is `true` when `paused` is set or the speed is 0 or
 * less. Divide durations by `rate`. A stopped effect keeps the rate it had: with another duration
 * it would jump to another place.
 */
export function useSpeed(speed = 1, paused = false): { rate: number; stopped: boolean } {
  const moves = speed > 0;
  const [last, setLast] = useState(moves ? multiplier(speed) : 1);
  const rate = moves ? multiplier(speed) : last;
  if (rate !== last) setLast(rate);
  return { rate, stopped: paused || !moves };
}

/** The root's `data-paused`: `"asked"` when the page stopped it, `""` for any other reason, absent while it runs. */
export function pausedValue(stopped: boolean, running: boolean): "asked" | "" | undefined {
  if (stopped) return "asked";
  return running ? undefined : "";
}
