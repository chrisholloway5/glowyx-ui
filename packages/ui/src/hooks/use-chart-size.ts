"use client";

import { type RefObject, useMemo, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useResizeObserver } from "./use-resize-observer.js";

export interface ChartSize {
  /** In whole CSS pixels, before any transform. */
  width: number;
  height: number;
  /** Whether a browser has said so. Until then it is the fallback. */
  measured: boolean;
}

/** The size of a chart in the middle column of a page. */
const usual = { width: 640, height: 256 };

const number = (length: string) => Number.parseFloat(length) || 0;

/** The room inside, at this moment: what an observer says is drawn only after the first paint. */
function roomIn(element: HTMLElement) {
  const style = getComputedStyle(element);
  return {
    width: element.clientWidth - number(style.paddingLeft) - number(style.paddingRight),
    height: element.clientHeight - number(style.paddingTop) - number(style.paddingBottom),
  };
}

/**
 * The size of a plot in pixels, for the few charts that can't be drawn in percent: swarms, hexagons,
 * labels that must not meet, a canvas. A server and the first render have `fallback`; the size itself is
 * there before the first paint.
 *
 * Measure a box that lies in the plot without holding it up, such as one with `absolute inset-0`. One
 * that grows with what is drawn in it would grow for ever.
 */
export function useChartSize(
  ref: RefObject<HTMLElement | null>,
  fallback: { width: number; height: number } = usual,
): ChartSize {
  const [size, setSize] = useState<ChartSize>();
  /** What the last size was before it was rounded. */
  const exact = useRef<{ width: number; height: number } | null>(null);
  const asked = useRef<HTMLElement | null>(null);

  function update({ width, height }: { width: number; height: number }) {
    // In a closed tab or accordion. The chart keeps what it has, and is told when that opens.
    if (!(width > 0 && height > 0)) return;
    const last = exact.current;
    // Not by the rounded numbers: 200.4 and 200.6 round to two sizes, and nothing has happened.
    if (last && Math.abs(width - last.width) < 1 && Math.abs(height - last.height) < 1) return;
    exact.current = { width, height };
    setSize({ width: Math.round(width), height: Math.round(height), measured: true });
  }

  useResizeObserver(ref, update, { box: "content-box" });

  // After every commit: a chart that was empty has its plot only later.
  useIsomorphicLayoutEffect(() => {
    if (asked.current === ref.current) return;
    asked.current = ref.current;
    if (ref.current) update(roomIn(ref.current));
  });

  const { width, height } = fallback;
  return useMemo(() => size ?? { width, height, measured: false }, [size, width, height]);
}
