"use client";

import { useEffect, useRef, useState } from "react";
import {
  createSpring,
  type SpringOptions,
  type SpringRest,
  springSettled,
  stepSpring,
} from "../lib/spring.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseSpringOptions extends SpringOptions, SpringRest {
  /**
   * Takes each number and writes it into a style, without a render. The first one comes before the
   * first paint. The hook then gives the target.
   */
  onFrame?: ((value: number) => void) | undefined;
}

/**
 * A number that goes to `target` like a thing on a spring. A new target on the way takes over its
 * place and its speed, so that nothing jerks. The first render stands on the target.
 *
 * It is there at once for people who asked for less motion. For a way that takes a certain time, take
 * `useTween`.
 */
export function useSpring(
  target: number,
  { rate, damping, near, slow, onFrame }: UseSpringOptions = {},
): number {
  const isStill = useReducedMotion();
  const spring = useRef(createSpring(target));
  /** The time of the last frame, also over a new target. Not set while it rests. */
  const clock = useRef<number | undefined>(undefined);
  const [shown, setShown] = useState(target);
  const isByHand = onFrame !== undefined;

  const show = useStableCallback(() => {
    const { x } = spring.current;
    if (!onFrame) return setShown(x);
    try {
      onFrame(x);
    } catch (error) {
      // In an effect it would take the whole page away.
      reportError(error);
    }
  });
  /** Moves it on, and says whether it has arrived. */
  const step = useStableCallback((delta: number) => {
    stepSpring(spring.current, target, delta, { rate, damping });
    return springSettled(spring.current, target, { near, slow });
  });

  // Also when the number changes hands.
  useIsomorphicLayoutEffect(() => show(), [isByHand, show]);

  useEffect(() => {
    const { x, v } = spring.current;
    // A target that isn't a number leaves it where it is.
    if (!Number.isFinite(target) || (x === target && v === 0)) {
      clock.current = undefined;
      return;
    }
    if (isStill || !Number.isFinite(x)) {
      clock.current = undefined;
      spring.current = createSpring(target);
      show();
      return;
    }
    const tick = (time: number) => {
      const isThere = step((time - (clock.current ?? time)) / 1000);
      clock.current = isThere ? undefined : time;
      if (!isThere) frame = requestAnimationFrame(tick);
      show();
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, isStill, step, show]);

  return isByHand ? target : shown;
}
