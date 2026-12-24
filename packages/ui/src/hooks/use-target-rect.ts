"use client";

import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

/** A CSS selector, a ref from `useRef`, a function that finds the element, or `null` for none. */
export type RectTarget = string | RefObject<Element | null> | (() => Element | null) | null;

export interface UseTargetRectOptions {
  /**
   * How long to wait for the element before `status` is `"missing"`, in milliseconds. `Infinity`
   * waits for ever. Default `3000`.
   */
  timeout?: number | undefined;
  /** Room added on every side of `rect`, in pixels. Default `0`. */
  padding?: number | undefined;
}

export type TargetRect =
  | {
      status: "found";
      element: Element;
      /** What can be seen of the element, or `null` while it is scrolled out of a box round it. */
      rect: DOMRect | null;
    }
  | {
      /** `"idle"` without a target, `"waiting"` until it is there, `"missing"` when that takes too long. */
      status: "idle" | "waiting" | "missing";
      element: null;
      rect: null;
    };

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Sight {
  element: Element | null;
  box: Box | null;
  missing: boolean;
}

/** How many frames in a row nothing may move before the measuring rests. */
const STILL = 5;
/** How often to look for an element that no change of the page announces, in ms: a style sheet that arrives, say. */
const LOOK_AGAIN = 200;
/** The longest a browser's timer can wait: anything longer fires at once. */
const LONGEST = 2 ** 31 - 1;
const EVERY_PERCENT = Array.from({ length: 101 }, (_, percent) => percent / 100);

const sameBox = (a: Box | null, b: Box | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.left === b.left &&
    a.top === b.top &&
    a.right === b.right &&
    a.bottom === b.bottom);

/** Whether the element takes up room and isn't hidden: a closed menu may be in the page as well. */
function isShown(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return (
    (width > 0 || height > 0) &&
    getComputedStyle(element).visibility === "visible" &&
    // Closed details, whose content has a size and isn't "hidden". Older browsers lack the method.
    element.checkVisibility?.() !== false
  );
}

/** Whether even `position: fixed` inside this element is placed by it, and not by the window. */
const holdsFixed = (style: CSSStyleDeclaration) =>
  [
    style.transform,
    style.translate,
    style.rotate,
    style.scale,
    style.perspective,
    style.filter,
    style.backdropFilter,
  ].some((value) => value && value !== "none") ||
  /paint|layout|strict|content/.test(style.contain) ||
  /transform|perspective|filter/.test(style.willChange);

/** The part of `box` that the scrolling and cutting boxes round the element let through. */
function visiblePart(element: Element, box: Box): Box | null {
  let { left, top, right, bottom } = box;
  let { position } = getComputedStyle(element);
  let inside: Element = element;
  for (;;) {
    const parent: Node | null = inside.assignedSlot ?? inside.parentNode;
    const around = parent instanceof ShadowRoot ? parent.host : parent;
    // What html and body cut, the window does, and a place outside the window is still a place.
    if (!(around instanceof Element) || around === document.body) break;
    if (around === document.documentElement) break;
    inside = around;
    const style = getComputedStyle(around);
    const holds =
      position === "fixed"
        ? holdsFixed(style)
        : position !== "absolute" || style.position !== "static" || holdsFixed(style);
    if (!holds) continue;
    position = style.position;
    const cutsX = !/^(visible)?$/.test(style.overflowX);
    const cutsY = !/^(visible)?$/.test(style.overflowY);
    if (!(cutsX || cutsY) || /^(inline|contents)$/.test(style.display)) continue;
    const outer = around.getBoundingClientRect();
    let edges: Box = outer;
    if (around instanceof HTMLElement && around.offsetWidth > 0 && around.offsetHeight > 0) {
      // Inside the borders and the scroll bars, in the size a transform gives them.
      const wide = outer.width / around.offsetWidth;
      const high = outer.height / around.offsetHeight;
      const x = outer.left + around.clientLeft * wide;
      const y = outer.top + around.clientTop * high;
      edges = {
        left: x,
        top: y,
        right: x + around.clientWidth * wide,
        bottom: y + around.clientHeight * high,
      };
    }
    if (cutsX) {
      left = Math.max(left, edges.left);
      right = Math.min(right, edges.right);
    }
    if (cutsY) {
      top = Math.max(top, edges.top);
      bottom = Math.min(bottom, edges.bottom);
    }
  }
  // A line drawn in SVG may have no height from the start, and is seen all the same.
  const gone = (size: number, whole: number) => size < 0 || (size === 0 && whole > 0);
  if (gone(right - left, box.right - box.left) || gone(bottom - top, box.bottom - box.top)) {
    return null;
  }
  return { left, top, right, bottom };
}

/** Looks for a selector's element. The one it has stays, as long as it matches and can be seen. */
function bySelector(selector: string): (now: Element | null) => Element | null {
  let wrong = false;
  return (now) => {
    if (wrong) return null;
    try {
      if (now?.isConnected && now.matches(selector) && isShown(now)) return now;
      return [...document.querySelectorAll(selector)].find(isShown) ?? null;
    } catch (error) {
      // For the console: a mistyped selector shouldn't take the page down.
      wrong = true;
      reportError(error);
      return null;
    }
  };
}

interface Follower {
  /** Looks at once if `find` has another element by now. */
  check: () => void;
  stop: () => void;
}

/** Tells `report` about the element that `find` finds, where it is, and each change of either. */
function followTarget(
  find: (now: Element | null) => Element | null,
  timeout: number,
  report: (sight: Sight) => void,
): Follower {
  const root = document.documentElement;
  let element: Element | null = null;
  let whole: Box | null = null;
  let box: Box | null = null;
  let frame = 0;
  let framesLeft = 0;
  let stopped = false;
  let patience: ReturnType<typeof setTimeout> | undefined;
  let again: ReturnType<typeof setInterval> | undefined;
  let moves: IntersectionObserver | undefined;
  let guarded: string | undefined;

  const isOnScreen = () =>
    whole !== null &&
    whole.bottom > 0 &&
    whole.right > 0 &&
    whole.top < root.clientHeight &&
    whole.left < root.clientWidth;

  function wake(): void {
    framesLeft = Math.max(framesLeft, 1);
    frame ||= requestAnimationFrame(tick);
  }

  function tick(): void {
    frame = 0;
    const moved = look((sight) => flushSync(() => report(sight)));
    // Whoever heard of it may have let go of the target, or be gone.
    if (stopped) return;
    // What moves for ever off screen isn't worth a frame.
    framesLeft = moved && isOnScreen() ? STILL : framesLeft - 1;
    if (framesLeft > 0) wake();
    else guard();
  }

  function settle(): void {
    clearTimeout(patience);
    clearInterval(again);
  }

  function search(): void {
    settle();
    again = setInterval(wake, LOOK_AGAIN);
    if (timeout > LONGEST) return;
    patience = setTimeout(() => {
      // A hidden tab draws no frames, so the element may be there and not have been noticed.
      // The looking goes on after this, since it may still come.
      if (!look(report)) report({ element: null, box: null, missing: true });
    }, timeout);
  }

  /** Whether the element or its place is another than last time. */
  function look(tell: typeof report): boolean {
    const next = find(element);
    const found = next !== element;
    const { left = 0, top = 0, right = 0, bottom = 0 } = next?.getBoundingClientRect() ?? {};
    const nextWhole = next && { left, top, right, bottom };
    const nextBox = next && nextWhole && visiblePart(next, nextWhole);
    const moved = found || !sameBox(whole, nextWhole);
    const changed = found || !sameBox(box, nextBox);
    if (found && element) sizes?.unobserve(element);
    element = next;
    whole = nextWhole;
    box = nextBox;
    if (found) {
      moves?.disconnect();
      guarded = undefined;
      if (next) {
        settle();
        sizes?.observe(next, { box: "border-box" });
      } else {
        search();
      }
    }
    if (changed) tell({ element, box, missing: false });
    return moved || changed;
  }

  /**
   * Watches a still element for a move that nothing else announces: an image above it that loads, a
   * neighbour that grows. The observed area is the element's own, so that any step leads out of it.
   */
  function guard(): void {
    if (!element || !whole || typeof IntersectionObserver === "undefined") return;
    const margin = isOnScreen()
      ? [
          -Math.floor(whole.top),
          -Math.floor(root.clientWidth - whole.right),
          -Math.floor(root.clientHeight - whole.bottom),
          -Math.floor(whole.left),
        ]
          .map((side) => `${side}px`)
          .join(" ")
      : "0px";
    if (margin === guarded) return;
    guarded = margin;
    moves?.disconnect();
    // The document, not the default: in a frame that would be the outermost page's window.
    moves = new IntersectionObserver(wake, {
      root: document,
      rootMargin: margin,
      threshold: EVERY_PERCENT,
    });
    moves.observe(element);
  }

  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(wake);
  const changes = new MutationObserver(wake);
  changes.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  // Scrolling doesn't bubble, but it can be caught on its way down, from any box of the page.
  const scrolling = { capture: true, passive: true };
  document.addEventListener("scroll", wake, scrolling);
  window.addEventListener("resize", wake);
  if (!look(report)) search();
  wake();

  return {
    check() {
      if (find(element) === element) return;
      look(report);
      wake();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      settle();
      sizes?.disconnect();
      moves?.disconnect();
      changes.disconnect();
      document.removeEventListener("scroll", wake, scrolling);
      window.removeEventListener("resize", wake);
    },
  };
}

/**
 * Follows where an element is in the window, for what is drawn over or beside it: the light of a
 * tour, a hint, a line to it. It waits for an element that isn't there yet, and goes on through
 * scrolling, resizing, movement and React putting another element in its place.
 *
 * `status` is `"found"` while the element can be shown. One that is hidden or has no box is
 * `"waiting"`, and `"missing"` after `timeout`; if it comes later it is found all the same.
 */
export function useTargetRect(
  target: RectTarget,
  { timeout = 3000, padding = 0 }: UseTargetRectOptions = {},
): TargetRect {
  // A function is often written inline, so another one is no sign of another target.
  const key = typeof target === "function" ? "function" : target;
  const [seen, setSeen] = useState<(Sight & { key: typeof key }) | null>(null);
  const latest = useRef(target);
  const follower = useRef<Follower | null>(null);

  useEffect(() => {
    latest.current = target;
    // A selector's element is found by watching the page. What a ref or a function gives is only known by asking.
    if (typeof target !== "string") follower.current?.check();
  });

  useEffect(() => {
    if (key === null) return;
    const find =
      typeof latest.current === "string"
        ? bySelector(latest.current)
        : () => {
            const now = latest.current;
            const element =
              typeof now === "function" ? now() : typeof now === "object" ? now?.current : null;
            return element?.isConnected && isShown(element) ? element : null;
          };
    const started = followTarget(find, timeout, (sight) => setSeen({ ...sight, key }));
    follower.current = started;
    return () => {
      started.stop();
      follower.current = null;
      // The same target may come back later, and be somewhere else by then.
      setSeen(null);
    };
  }, [key, timeout]);

  return useMemo(() => {
    if (key === null) return { status: "idle", element: null, rect: null };
    // What was seen of the last target says nothing about this one.
    const sight = seen?.key === key ? seen : null;
    if (!sight?.element) {
      return { status: sight?.missing ? "missing" : "waiting", element: null, rect: null };
    }
    const { element, box } = sight;
    const rect =
      box &&
      new DOMRect(
        box.left - padding,
        box.top - padding,
        box.right - box.left + 2 * padding,
        box.bottom - box.top + 2 * padding,
      );
    return { status: "found", element, rect };
  }, [key, seen, padding]);
}
