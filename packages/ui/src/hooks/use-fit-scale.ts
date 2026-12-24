"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { observeSize } from "../lib/observe-size.js";

/** A layout effect does nothing on a server, and React 18 complains about it there. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface UseFitScaleOptions {
  /**
   * The width of the box when there is room enough, in px. The server and the first render go by it.
   * Default `naturalWidth`.
   */
  initialWidth?: number | undefined;
  /** The factor is never above this. Default: no limit, so in a wide box the content grows. */
  max?: number | undefined;
}

/** To a thousandth, so that a width that flickers by parts of a pixel is no change. */
function factorFor(width: number, naturalWidth: number, max: number): number {
  const factor = width / naturalWidth;
  // A width of 0 or none at all is no question that has an answer: 1 changes nothing.
  return Number.isFinite(factor) && factor > 0
    ? Math.round(Math.min(factor, max) * 1000) / 1000
    : 1;
}

/** The width between the paddings, before any transform. NaN when the browser doesn't say. */
function innerWidth(element: Element): number {
  const style = getComputedStyle(element);
  const px = (value: string) => Number.parseFloat(value) || 0;
  const width = Number.parseFloat(style.width);
  if (style.boxSizing !== "border-box") return width;
  return (
    width -
    px(style.paddingLeft) -
    px(style.paddingRight) -
    px(style.borderLeftWidth) -
    px(style.borderRightWidth)
  );
}

/**
 * The factor by which content laid out `naturalWidth` px wide has to be scaled to fill the width of the
 * element in `ref`, between its paddings. It follows the element's size. While the element is hidden
 * the last factor stays.
 */
export function useFitScale(
  ref: RefObject<Element | null>,
  naturalWidth: number,
  { initialWidth = naturalWidth, max = Number.POSITIVE_INFINITY }: UseFitScaleOptions = {},
): number {
  const [width, setWidth] = useState(initialWidth);
  const factor = factorFor(width, naturalWidth, max);

  const held = useRef<{ element: Element | null; stop?: () => void } | null>(null);
  const measured = useRef(0);
  const check = useRef(() => {});

  // No dependencies on purpose: a look after every render finds an element that comes later. Before the
  // paint, so that nothing is seen in the wrong size first.
  useBrowserLayoutEffect(() => {
    check.current = () => {
      const now = measured.current;
      if (now > 0 && factorFor(now, naturalWidth, max) !== factor) setWidth(now);
    };
    const element = ref.current;
    if (held.current?.element !== element) {
      held.current?.stop?.();
      measured.current = element ? innerWidth(element) : 0;
      held.current = element && {
        element,
        stop: observeSize(
          element,
          ({ width }) => {
            measured.current = width;
            check.current();
          },
          { box: "content-box" },
        ),
      };
    }
    check.current();
  });

  useBrowserLayoutEffect(
    () => () => {
      held.current?.stop?.();
      held.current = null;
    },
    [],
  );

  return factor;
}
