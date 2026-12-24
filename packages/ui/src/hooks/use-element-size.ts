"use client";

import { type RefObject, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useResizeObserver } from "./use-resize-observer.js";

/** In CSS pixels, before any transform. */
export interface ElementSize {
  width: number;
  height: number;
}

export interface UseElementSizeOptions {
  /**
   * What to measure: `"border-box"` counts padding and border, `"content-box"` only the room inside.
   * Default `"border-box"`.
   */
  box?: "border-box" | "content-box" | undefined;
  /** Gives whole pixels, which spares renders while an edge is dragged. Default `true`. */
  round?: boolean | undefined;
}

/**
 * The size at this moment, or `undefined` for what only the observer can measure (SVG, inline text).
 * Not from getBoundingClientRect, which counts transforms: a dialog that grows would be too small.
 */
function measure(element: Element, box: "border-box" | "content-box"): ElementSize | undefined {
  if (!(element instanceof HTMLElement)) return undefined;
  const style = getComputedStyle(element);
  if (style.display === "inline" && element.clientWidth === 0) return undefined;
  if (box === "border-box") return { width: element.offsetWidth, height: element.offsetHeight };
  const less = (a: string, b: string) => (Number.parseFloat(a) || 0) + (Number.parseFloat(b) || 0);
  return {
    width: Math.max(0, element.clientWidth - less(style.paddingLeft, style.paddingRight)),
    height: Math.max(0, element.clientHeight - less(style.paddingTop, style.paddingBottom)),
  };
}

/**
 * The width and height of the element in `ref`, as they change. The first size is there before the
 * paint. `undefined` on a server and while there is no element; a hidden one is 0 by 0.
 *
 * To do something with the size without rendering, use `useResizeObserver`. If only the look depends
 * on it, a container query needs no script.
 */
export function useElementSize(
  ref: RefObject<Element | null>,
  { box = "border-box", round = true }: UseElementSizeOptions = {},
): ElementSize | undefined {
  const [size, setSize] = useState<ElementSize>();
  // Beside the state, so that a size that says nothing new isn't even handed to React.
  const last = useRef<ElementSize | undefined>(undefined);
  /** With its parts of a pixel, for a `round` that is turned off later. */
  const exact = useRef<ElementSize | undefined>(undefined);
  const asked = useRef<{ element: Element | null; box: string; round: boolean } | null>(null);

  function update(next: ElementSize | undefined): void {
    exact.current = next;
    const now =
      next && round ? { width: Math.round(next.width), height: Math.round(next.height) } : next;
    if (now?.width === last.current?.width && now?.height === last.current?.height) return;
    last.current = now;
    setSize(now);
  }

  useResizeObserver(ref, update, { box });

  // After every commit, as another element may stand in the ref by then.
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    const before = asked.current;
    const isSame = before?.element === element && before.box === box;
    if (isSame && before.round === round) return;
    asked.current = { element, box, round };
    if (isSame) update(exact.current);
    else update(element ? measure(element, box) : undefined);
  });

  return size;
}
