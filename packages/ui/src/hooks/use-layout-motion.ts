"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseLayoutMotionOptions {
  /**
   * Which elements in the container glide. Default `"[data-motion-key]"`. One without that attribute
   * is known by itself, so it glides as long as React keeps the same element.
   */
  selector?: string | undefined;
  /** How long a glide takes, in milliseconds. Default `300`. */
  duration?: number | undefined;
  /**
   * Whether an element that changes its size grows or shrinks to it as well. What is in it is
   * stretched on the way, but for a child marked `data-motion-steady`. Default `false`.
   */
  size?: boolean | undefined;
  /** Leaves an element out, such as the card that a pointer is dragging. */
  skip?: ((element: Element) => boolean) | undefined;
}

type Key = string | Element;

/** Where an element is in its container and how large, in the container's own pixels. */
interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Pair = [number, number];

interface Glide {
  element: Element;
  /** How far away it starts. */
  by: Pair;
  /** How much larger it starts, along each axis. */
  scale: Pair;
  /** Its children that keep their shape, each with the place that stays put in it. */
  steady: { child: Element; origin: string }[];
}

/** How long a measurement holds. The render it was made for may come late, in a transition. */
const FRESH = 1000;
/** 1 - (1 - t)³, as CSS writes it. */
const EASE = "cubic-bezier(0.3333, 1, 0.6667, 1)";
const eased = (t: number) => 1 - (1 - t) ** 3;
/** Steps in which a steady child is held against its parent's scale, which no curve in CSS does. */
const STEPS = 16;

/** Whether two places are more than a rounding apart. */
const differs = (a: number, b: number) => Math.abs(a - b) > 0.5;

const keyOf = (element: Element): Key => element.getAttribute("data-motion-key") ?? element;

/** The boxes of `elements`, all in one read. Scrolling the page or the container changes none of them. */
function boxesOf(container: Element, elements: Iterable<Element>): Map<Element, Box> {
  const outer = container.getBoundingClientRect();
  // In a slide or a preview that is drawn smaller, a pixel on the screen is more than one of its own.
  const own = (container as HTMLElement).offsetWidth;
  const scale = (own && outer.width / own) || 1;
  const boxes = new Map<Element, Box>();
  for (const element of elements) {
    const { left, top, width, height } = element.getBoundingClientRect();
    if (!width && !height) continue;
    boxes.set(element, {
      x: (left - outer.left) / scale + container.scrollLeft,
      y: (top - outer.top) / scale + container.scrollTop,
      width: width / scale,
      height: height / scale,
    });
  }
  return boxes;
}

/**
 * The children that keep their shape while `element` grows. Each is held at the corner of `element` at
 * which text begins, so that what it shows stays where people read it.
 */
function steadyIn(element: Element, now: Box): Glide["steady"] {
  const children = [...element.children].filter((one) => one.hasAttribute("data-motion-steady"));
  if (!children.length) return [];
  const outer = element.getBoundingClientRect();
  const rtl = getComputedStyle(element).direction === "rtl";
  const own = now.width / outer.width || 1;
  return children.map((child) => {
    const box = child.getBoundingClientRect();
    const x = rtl ? outer.right - box.left : outer.left - box.left;
    return { child, origin: `${x * own}px ${(outer.top - box.top) * own}px` };
  });
}

/** What a steady child does while its parent goes from `scale` to its own size: the opposite, at each step. */
const against = ([x, y]: Pair, transformOrigin: string): Keyframe[] =>
  Array.from({ length: STEPS + 1 }, (_, step) => {
    const at = eased(step / STEPS);
    return { scale: `${1 / (x + (1 - x) * at)} ${1 / (y + (1 - y) * at)}`, transformOrigin };
  });

/**
 * Lets elements glide from where they were to where a render puts them. Call the function it returns
 * right before the state change that moves things, in the component that renders them. After the
 * commit, each element that was measured glides from its old place to its new one. The hook only
 * moves pictures: the page's order, its layout and the focus are what the render made them.
 */
export function useLayoutMotion(
  containerRef: RefObject<Element | null>,
  options: UseLayoutMotionOptions = {},
): () => void {
  const { selector = "[data-motion-key]", duration = 300, size = false, skip } = options;
  const reduced = useReducedMotion();
  const before = useRef<{ boxes: Map<Key, Box>; at: number } | null>(null);
  const gliding = useRef(new Map<Element, Animation[]>());

  const measure = useStableCallback(() => {
    before.current = null;
    const container = containerRef.current;
    if (!container || reduced || typeof container.animate !== "function") return;
    // With their animations running, so that a change in mid-glide starts from what people see.
    const boxes = new Map<Key, Box>();
    for (const [element, box] of boxesOf(container, container.querySelectorAll(selector))) {
      const key = keyOf(element);
      if (!boxes.has(key)) boxes.set(key, box);
    }
    before.current = { boxes, at: performance.now() };
  });

  const stop = useCallback((element: Element) => {
    for (const animation of gliding.current.get(element) ?? []) animation.cancel();
    gliding.current.delete(element);
  }, []);

  // After every commit: only it says that the change has come.
  useIsomorphicLayoutEffect(() => {
    const from = before.current;
    const container = containerRef.current;
    if (!from || !container) return;
    if (reduced || performance.now() - from.at > FRESH) {
      before.current = null;
      return;
    }
    const elements = [...container.querySelectorAll(selector)].filter((one) => !skip?.(one));
    for (const element of elements) stop(element);

    const boxes = boxesOf(container, elements);
    const rtl = getComputedStyle(container).direction === "rtl";
    // One that grows is scaled round its middle. Of any other, the corner where its text begins glides.
    const [atX, atY] = size ? [0.5, 0.5] : [rtl ? 1 : 0, 0];
    /** How far each element is put back at the start, with all that is in it. */
    const back = new Map<Element | null | undefined, Pair>();
    const glides: Glide[] = [];
    // An element stands in the page before what is in it, so its way is known by then.
    for (const [element, now] of boxes) {
      const old = from.boxes.get(keyOf(element));
      if (!old) continue;
      const way: Pair = [
        old.x - now.x + (old.width - now.width) * atX,
        old.y - now.y + (old.height - now.height) * atY,
      ];
      back.set(element, way);
      // A card in a column that moves too is carried by the column: only the rest is its own.
      const [aroundX, aroundY] = back.get(element.parentElement?.closest(selector)) ?? [0, 0];
      const by: Pair = [way[0] - aroundX, way[1] - aroundY];
      const grows =
        size && (differs(old.width, now.width) || differs(old.height, now.height))
          ? now.width * now.height * old.width * old.height > 0
          : false;
      if (!grows && !differs(by[0], 0) && !differs(by[1], 0)) continue;
      glides.push({
        element,
        by,
        scale: grows ? [old.width / now.width, old.height / now.height] : [1, 1],
        steady: grows ? steadyIn(element, now) : [],
      });
    }
    // A commit that moved nothing was not the one: another state may have been set first.
    if (!glides.length) return;
    before.current = null;

    // Nothing is measured from here on, or the browser would lay the page out once for each element.
    for (const { element, by, scale, steady } of glides) {
      const timing = { duration, easing: EASE };
      const animations = [
        element.animate([{ translate: `${by[0]}px ${by[1]}px` }, { translate: "0px 0px" }], {
          ...timing,
          composite: "add",
        }),
      ];
      if (scale[0] !== 1 || scale[1] !== 1) {
        animations.push(element.animate([{ scale: scale.join(" ") }, { scale: "1 1" }], timing));
      }
      for (const { child, origin } of steady) {
        animations.push(child.animate(against(scale, origin), { duration }));
      }
      gliding.current.set(element, animations);
      for (const animation of animations) {
        animation.onfinish = () => {
          if (gliding.current.get(element) === animations) gliding.current.delete(element);
        };
      }
    }
  });

  useEffect(
    () => () => {
      for (const element of [...gliding.current.keys()]) stop(element);
    },
    [stop],
  );

  return measure;
}
