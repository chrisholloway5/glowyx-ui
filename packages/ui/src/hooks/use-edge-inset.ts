"use client";

import { type RefCallback, type RefObject, useEffect, useLayoutEffect, useState } from "react";
import { coverEdge } from "../lib/cover-edge.js";
import type { Edge } from "../lib/edge-inset.js";

export interface UseEdgeInsetOptions {
  /** `false` gives the bar's room back: set it when the bar begins to leave. Default `true`. */
  active?: boolean | undefined;
  /** Bars with a lower number are nearer the edge; those with the same one stand as they came. Default `0`. */
  order?: number | undefined;
  /** The element that scrolls, when it isn't the page. The bar has to be inside it or beside it. */
  container?: RefObject<HTMLElement | null> | undefined;
}

interface Bar {
  element: HTMLElement;
  order: number;
  height: number;
}

/** The bars at one edge of one scrolling element. */
interface Side {
  bars: Bar[];
  /** The app's own scroll-padding in the style attribute, to be put back. */
  padding: string;
}

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

const sides: Record<Edge, WeakMap<HTMLElement, Side>> = {
  top: new WeakMap(),
  bottom: new WeakMap(),
};

/**
 * Between a bar and what has focus: its ring needs room. Of a field, Firefox and Safari only scroll to the line of
 * text, so what stands above and below it inside the field, up to 12 px, has to fit in here as well.
 */
const CLEAR = "1.25rem";

const px = (value: string) => Number.parseFloat(value) || 0;

/** The room a bar takes, its margins with it: a floating bar's gap is its margin. */
function roomOf(element: HTMLElement, height = element.offsetHeight): number {
  const style = getComputedStyle(element);
  // Hidden by a media query, say.
  if (style.display === "none") return 0;
  return height + px(style.marginTop) + px(style.marginBottom);
}

/** Tells the page, and each bar, how much room the bars take. */
function write(root: HTMLElement, edge: Edge, side: Side) {
  let sum = 0;
  for (const { element, height } of side.bars) {
    element.style.setProperty("--glowyx-inset-before", `${sum}px`);
    sum += height;
  }
  const inset = `--glowyx-inset-${edge}`;
  const padding = `scroll-padding-${edge}`;
  // Without ours for a moment, so that the app's own can be read: it may change with the window's width.
  root.style.setProperty(padding, side.padding);
  if (side.bars.length === 0) {
    root.style.removeProperty(inset);
    root.style.removeProperty(`--glowyx-kept-${edge}`);
    return;
  }
  const own = getComputedStyle(root).getPropertyValue(padding);
  root.style.setProperty(inset, `${sum}px`);
  // The browser adds a heading's scroll margin to the padding below. So whatever keeps clear of the bars by
  // its margin takes this off again, or a jump would end the height of the bars too low.
  root.style.setProperty(`--glowyx-kept-${edge}`, `${sum}px`);
  // Keeps what gets focus, or is jumped to, from hiding behind a bar.
  root.style.setProperty(
    padding,
    `calc(${!own || own === "auto" ? "0px" : own} + var(${inset}, 0px) + ${CLEAR})`,
  );
}

function addBar(root: HTMLElement, edge: Edge, element: HTMLElement, order: number): () => void {
  const side = sides[edge].get(root) ?? {
    bars: [],
    padding: root.style.getPropertyValue(`scroll-padding-${edge}`),
  };
  sides[edge].set(root, side);
  const bar: Bar = { element, order, height: roomOf(element) };
  // The sort keeps the order of equals.
  side.bars = [...side.bars, bar].sort((a, b) => a.order - b.order);
  write(root, edge, side);

  let observer: ResizeObserver | undefined;
  if (typeof ResizeObserver !== "undefined") {
    observer = new ResizeObserver(([entry]) => {
      // To the fraction of a pixel, and without the scale of a bar that is coming in.
      const height = roomOf(element, entry?.borderBoxSize?.[0]?.blockSize);
      if (height === bar.height) return;
      bar.height = height;
      write(root, edge, side);
    });
    observer.observe(element, { box: "border-box" });
  }

  return () => {
    observer?.disconnect();
    side.bars = side.bars.filter((other) => other !== bar);
    write(root, edge, side);
    if (side.bars.length === 0) sides[edge].delete(root);
  };
}

/**
 * For a bar that is fixed to the top or the bottom of the screen: put the ref it returns on the bar,
 * and `bottom: var(--glowyx-inset-before, 0px)` in its styles. Bars at one edge then stand on each
 * other, `--glowyx-inset-bottom` on the page says how much room they take together, and what gets
 * focus scrolls clear of them.
 */
export function useEdgeInset(
  edge: Edge,
  options: UseEdgeInsetOptions = {},
): RefCallback<HTMLElement> {
  const { active = true, order = 0, container } = options;
  // In state, so that a bar that comes later, or is replaced, is noticed.
  const [element, setElement] = useState<HTMLElement | null>(null);

  // Before the first paint, or the bars would be seen to jump.
  useBrowserLayoutEffect(() => {
    if (!element || !active) return;
    const page = document.documentElement;
    const root = container?.current ?? page;
    const remove = addBar(root, edge, element, order);
    // Toasts are beside such a box, so they hear of its bars from the page.
    const uncover = edge === "bottom" && root !== page ? coverEdge(element) : undefined;
    return () => {
      uncover?.();
      remove();
    };
  }, [element, active, edge, order, container]);

  return setElement;
}
