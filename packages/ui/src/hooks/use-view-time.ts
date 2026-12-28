"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { useIdle } from "./use-idle.js";
import { useInView } from "./use-in-view.js";
import { usePageVisible } from "./use-page-visible.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseViewTimeOptions {
  /**
   * How much of the element has to show, from 0 to 1. Of one that is taller than the window, that
   * share of the window. Default `0.5`.
   */
  atLeast?: number | undefined;
  /** How long without a move, a press or a key until nobody is there, in milliseconds. Default `30000`. */
  idleAfter?: number | undefined;
  /**
   * Called with all the time so far, in milliseconds, each time the looking ends: scrolled away, the
   * tab hidden, nobody there, or the component gone. The last call counts.
   */
  onTime?: ((ms: number) => void) | undefined;
}

/** A second, in milliseconds. */
const EVERY = 1000;

/**
 * How long somebody has really looked at an element, in whole seconds: while enough of it is on
 * screen, the tab is open, and there is a sign of life now and then. `0` on a server.
 */
export function useViewTime(
  ref: RefObject<Element | null>,
  { atLeast = 0.5, idleAfter = 30_000, onTime }: UseViewTimeOptions = {},
): number {
  const [seconds, setSeconds] = useState(0);
  const isInView = useInView(ref, { amount: atLeast });
  const isOpen = usePageVisible();
  const isIdle = useIdle(idleAfter);
  const isLooking = isInView && isOpen && !isIdle;
  const total = useRef(0);
  const tell = useStableCallback(onTime);

  useEffect(() => {
    if (!isLooking) return;
    let last = performance.now();
    const add = () => {
      const now = performance.now();
      // A computer that slept in between counts for no more than a moment.
      total.current += Math.min(now - last, 2 * EVERY);
      last = now;
      setSeconds(Math.floor(total.current / 1000));
    };
    // Waits for the next full second, not for one more: a clock that rings a moment early would leave one out.
    const wait = () => EVERY - (total.current % EVERY);
    let timer = setTimeout(function look() {
      add();
      timer = setTimeout(look, wait());
    }, wait());
    // The clean-up of a hidden tab runs before a phone puts the page away. Nothing tells of the end after that.
    return () => {
      clearTimeout(timer);
      add();
      try {
        tell(total.current);
      } catch (error) {
        // A blocker may have taken the statistics away. In an effect that would take the whole page along.
        reportError(error);
      }
    };
  }, [isLooking, tell]);

  return seconds;
}
