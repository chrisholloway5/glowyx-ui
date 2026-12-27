"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import { findScroller, pageOf, placeInView } from "../lib/scroll-range.js";
import { useAttach } from "./use-attach.js";

/** A side of `scroll-padding` in px. It is in px or a share of the view, and `auto` is none. */
function padding(value: string, view: number): number {
  const size = Number.parseFloat(value) || 0;
  return value.endsWith("%") ? (size / 100) * view : size;
}

/** For so many frames after the Tab key the browser may still scroll by itself, as Safari does. */
const LATE = 10;

/** Scrolls to `place`, and on by what a bar at the edge of the view still covers of `target`. */
function show(target: HTMLElement, scroller: Element | null, place: number): void {
  const box = scroller ?? pageOf(target);
  // Instantly: the next Tab would lose its place in a glide.
  const go = (to: number) =>
    box.scrollTo({
      top: Math.min(Math.max(to, 0), box.scrollHeight - box.clientHeight),
      behavior: "instant",
    });
  go(place);

  const look = () => {
    const seen = placeInView(target, scroller, "y");
    if (!seen) return null;
    const above = seen.box.start - seen.view.start;
    return { above, below: seen.view.size - above - seen.box.size, view: seen.view.size };
  };
  const now = look();
  if (!now) return;
  const style = getComputedStyle(box);
  const top = padding(style.scrollPaddingTop, now.view);
  const bottom = padding(style.scrollPaddingBottom, now.view);
  // Only what lies under the padding. What is further out will be moved in by the effect itself.
  let shift = 0;
  if (now.above >= 0 && now.above < top) shift = now.above - top;
  else if (now.below >= 0 && now.below < bottom) {
    shift = Math.min(bottom - now.below, now.above - top);
  }
  if (Math.abs(shift) < 1) return;
  const { scrollTop } = box;
  go(scrollTop + shift);
  // What is stuck stays where it was, and then the first place was the right one.
  const after = look();
  if (after && Math.abs(after.above - now.above) < 1) go(scrollTop);
}

/**
 * Scrolls to a control inside `ref` that takes the focus where nobody can see it. Browsers go by its
 * box, and think that one which is stuck, covered or moved away is in view.
 *
 * `place` says at which scroll position of the page, or of the box it scrolls in, `target` can be
 * seen whole, in px, or `null` when it can be seen already. The scroller's `scroll-padding` is added.
 * Only focus from the keyboard is answered: under a pointer the page must not jump.
 */
export function useFocusInSight(
  ref: RefObject<HTMLElement | null>,
  place: (target: HTMLElement) => number | null,
): void {
  const callback = useRef(place);
  useEffect(() => {
    callback.current = place;
  });

  const attach = useCallback((element: HTMLElement) => {
    const page = element.ownerDocument;
    let frame = 0;
    /** `:focus-visible` holds for a text field that was clicked, too. */
    let pointed = false;
    /** The Tab key moves the focus, and not a script, which may scroll next. */
    let tabbed = false;
    /** What had the focus when the window lost it. It gets it back with the window. */
    let left: EventTarget | null = null;

    const focused = (target: HTMLElement) =>
      (target.getRootNode() as Document | ShadowRoot).activeElement === target;
    // Whatever somebody does next has the last word.
    const onPointer = () => {
      pointed = true;
      stop();
    };
    const onKey = ({ key }: KeyboardEvent) => {
      pointed = false;
      tabbed = key === "Tab";
      stop();
    };
    const stop = () => cancelAnimationFrame(frame);
    const onLeave = ({ target }: FocusEvent) => {
      left = focused(target as HTMLElement) ? target : null;
    };
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      cancelAnimationFrame(frame);
      if (target === left || pointed || !target.matches(":focus-visible")) return;
      let turns = tabbed ? LATE : 1;
      tabbed = false;
      let last = Number.NaN;
      // The browser scrolls first, and then there is one of us. What it scrolls later, it does over our heads.
      const look = () => {
        if (!focused(target)) return;
        const scroller = findScroller(element, "y");
        const box = scroller ?? pageOf(target);
        if (box.scrollTop !== last) {
          const to = callback.current(target);
          if (to !== null && !Number.isNaN(to)) show(target, scroller, to);
          last = box.scrollTop;
        }
        if (--turns > 0) frame = requestAnimationFrame(look);
      };
      frame = requestAnimationFrame(look);
    };

    page.addEventListener("pointerdown", onPointer, true);
    page.addEventListener("keydown", onKey, true);
    page.addEventListener("wheel", stop, { capture: true, passive: true });
    element.addEventListener("focusout", onLeave);
    element.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      page.removeEventListener("pointerdown", onPointer, true);
      page.removeEventListener("keydown", onKey, true);
      page.removeEventListener("wheel", stop, true);
      element.removeEventListener("focusout", onLeave);
      element.removeEventListener("focusin", onFocus);
    };
  }, []);
  useAttach(ref, attach);
}
