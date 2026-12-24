"use client";

import { type RefObject, useRef } from "react";
import { observeSize } from "../lib/observe-size.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseResizeObserverOptions {
  /**
   * What to measure: `"border-box"` counts padding and border, `"content-box"` only the room inside.
   * Default `"border-box"`.
   */
  box?: "border-box" | "content-box" | undefined;
  /** Whether to watch. Default `true`. */
  enabled?: boolean | undefined;
}

/**
 * Runs `onResize` when the element in `ref` is first there and at each change of its size, before it
 * is painted and without rendering. `onResize` may be a new function in every render.
 *
 * To draw something else at another size, `useElementSize` is the shorter way.
 */
export function useResizeObserver(
  ref: RefObject<Element | null>,
  onResize: (size: { width: number; height: number }, entry: ResizeObserverEntry) => void,
  { box = "border-box", enabled = true }: UseResizeObserverOptions = {},
): void {
  const report = useStableCallback(onResize);
  const watch = useRef<{ element: Element; box: typeof box; stop: () => void } | null>(null);

  // No dependencies on purpose: comparing after every commit is what finds a replaced element. A
  // layout effect, unlike useAttach's: the first call then comes before the first paint, too.
  useIsomorphicLayoutEffect(() => {
    const element = enabled ? ref.current : null;
    const held = watch.current;
    if (held ? held.element === element && held.box === box : !element) return;
    held?.stop();
    watch.current = element && { element, box, stop: observeSize(element, report, { box }) };
  });

  useIsomorphicLayoutEffect(
    () => () => {
      watch.current?.stop();
      watch.current = null;
    },
    [],
  );
}
