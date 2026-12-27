"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseTweenOptions {
  /** How long the way takes, in milliseconds. Default `400`. */
  duration?: number | undefined;
  /** How far the way is, from 0 to 1, for a share of the time. Default: quick at first, then slower. */
  easing?: ((time: number) => number) | undefined;
  /** Goes to the value at once, in the same render. Default `false`. */
  jump?: boolean | undefined;
  /** Called with the value when it has arrived. Not at the first render, nor for a way broken off. */
  onDone?: ((value: number) => void) | undefined;
}

const easeOut = (time: number) => 1 - (1 - time) ** 3;

/**
 * A number on its way to `value`, for charts, meters and sums. The first render has the value at once:
 * a page never begins by counting up. A new value in the middle starts from what is shown.
 *
 * It jumps there for people who asked for less motion, on a server, with `jump`, and to or from a value
 * that isn't finite.
 */
export function useTween(
  value: number,
  { duration = 400, easing = easeOut, jump = false, onDone }: UseTweenOptions = {},
): number {
  const isStill = useReducedMotion();
  const [shown, setShown] = useState(value);
  // There is no way to a value that isn't finite, nor from one.
  const isAtOnce = jump || isStill || !(duration > 0) || !Number.isFinite(value - shown);
  /** The same without waiting for a render. */
  const now = useRef(value);
  const isOnWay = useRef(false);
  const wayOf = useStableCallback(() => ({ duration, easing }));
  const done = useStableCallback(onDone);

  useEffect(() => {
    const from = now.current;
    const show = (next: number) => {
      now.current = next;
      setShown(next);
    };
    const arrive = () => {
      isOnWay.current = false;
      show(value);
      try {
        done(value);
      } catch (error) {
        // In an effect it would take the whole page away.
        reportError(error);
      }
    };
    if (Object.is(from, value)) {
      // Back to where it stands, before it has got anywhere else.
      if (isOnWay.current) arrive();
      return;
    }
    if (isAtOnce) return arrive();

    isOnWay.current = true;
    const { duration, easing } = wayOf();
    const began = performance.now();
    const step = (time: number) => {
      // By the clock and not by frames: a tab that comes back is there at once.
      const share = (time - began) / duration;
      if (share >= 1) return arrive();
      show(from + (value - from) * easing(Math.max(0, share)));
      frame = requestAnimationFrame(step);
    };
    let frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, isAtOnce, wayOf, done]);

  return isAtOnce ? value : shown;
}
