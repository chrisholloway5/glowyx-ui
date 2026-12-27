"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { useMotionScope } from "./use-motion-scope.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

/** How a movement ended: it ran to its end, something stopped it, or it never began. */
export type KeyframesResult = "finished" | "canceled" | "skipped";

export interface UseKeyframesOptions {
  /** How long a movement takes, in milliseconds. Default `300`. */
  duration?: number | undefined;
  /** Its easing, as CSS writes it. Default `"ease-out"`. */
  easing?: string | undefined;
  /** What `play` does while one is going: `"replace"` stops that one, `"ignore"` lets it be. Default `"replace"`. */
  overlap?: "replace" | "ignore" | undefined;
}

export interface UseKeyframesReturn {
  /**
   * Plays a movement and tells how it ended. It rejects only when the browser can't read the keyframes.
   * `options` go before those of the hook.
   */
  play(
    keyframes: Keyframe[] | PropertyIndexedKeyframes,
    options?: KeyframeAnimationOptions,
  ): Promise<KeyframesResult>;
  /** Stops the movement that is going: the element is as CSS has it again. */
  cancel(): void;
  /** Whether a movement is going now. */
  playing: boolean;
}

/** A movement that is going. */
interface Run {
  element: Element;
  animation: Animation;
  /** Whether the element keeps the look of the end. */
  filled: boolean;
  settled: boolean;
  resolve(result: KeyframesResult): void;
}

/**
 * Plays a short movement on an element when something happens: a shake after a wrong code, a flash of a
 * row that changed. It is the browser's own `element.animate()`, and afterwards the element is as CSS has
 * it again. Nothing moves with reduced motion or in a `MotionScope` that is paused.
 */
export function useKeyframes<E extends Element>(
  ref: RefObject<E | null>,
  options: UseKeyframesOptions = {},
): UseKeyframesReturn {
  const { duration = 300, easing = "ease-out", overlap = "replace" } = options;
  const reduced = useReducedMotion();
  const scope = useMotionScope();
  const still = reduced || (scope?.paused ?? false);

  const [playing, setPlaying] = useState(false);
  const run = useRef<Run | null>(null);
  const alive = useRef(true);

  // Each movement ends once. Only the end of the newest one changes `playing`.
  const settle = useCallback((record: Run, result: KeyframesResult): void => {
    if (record.settled) return;
    record.settled = true;
    if (result === "finished" && record.filled) {
      try {
        record.animation.commitStyles();
      } catch {
        // An element that isn't drawn has no look to keep.
      }
      record.animation.cancel();
    }
    if (run.current === record) {
      run.current = null;
      if (alive.current) setPlaying(false);
    }
    record.resolve(result);
  }, []);

  const cancel = useStableCallback(() => {
    const record = run.current;
    if (!record) return;
    record.animation.cancel();
    settle(record, "canceled");
  });

  const play = useStableCallback(
    async (
      keyframes: Keyframe[] | PropertyIndexedKeyframes,
      call?: KeyframeAnimationOptions | undefined,
    ): Promise<KeyframesResult> => {
      const element = ref.current;
      if (!element || typeof element.animate !== "function") return "skipped";

      const merged: KeyframeAnimationOptions = { duration, easing, ...call };
      const filled = merged.fill === "forwards" || merged.fill === "both";
      if ((still && !filled) || (overlap === "ignore" && run.current)) return "skipped";

      // Keyframes that are wrong throw, and the one before goes on.
      const animation = element.animate(
        keyframes,
        still ? { ...merged, delay: 0, duration: 0 } : merged,
      );
      cancel();
      const record: Run = { element, animation, filled, settled: false, resolve: () => {} };
      const done = new Promise<KeyframesResult>((resolve) => {
        record.resolve = resolve;
      });
      run.current = record;
      setPlaying(true);

      // An animation that is cancelled rejects, which is no fault here.
      animation.finished.then(
        () => settle(record, "finished"),
        () => settle(record, "canceled"),
      );
      return done;
    },
  );

  // The element may go, or another take its place, while the component stays.
  useEffect(() => {
    if (run.current && run.current.element !== ref.current) cancel();
  });

  // Paused in the middle of one: on to its end at once.
  useEffect(() => {
    if (!still || !run.current) return;
    try {
      run.current.animation.finish();
    } catch {
      // One that goes on for ever has no end.
      cancel();
    }
  }, [still, cancel]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      cancel();
    };
  }, [cancel]);

  return { play, cancel, playing };
}
