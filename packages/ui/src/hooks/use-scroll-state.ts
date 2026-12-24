"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

export interface UseScrollStateOptions {
  /** The ref of the area that scrolls. Without it, the page. */
  target?: RefObject<Element | null> | undefined;
  /** How far, in px, a move has to go the other way before `direction` turns round. Default `8`. */
  threshold?: number | undefined;
  /** Default `"y"`. */
  axis?: "x" | "y" | undefined;
}

interface ScrollAnswers {
  /** Whether it stands at its start, or within 1px of it. */
  atStart: boolean;
  /** Whether nothing follows. Also `true` when everything fits. */
  atEnd: boolean;
  /** The way it last moved: `"forward"` is towards the end. `null` until it moves. */
  direction: "forward" | "back" | null;
  /** Whether there is more than fits. */
  overflowing: boolean;
}

export interface UseScrollStateReturn extends ScrollAnswers {
  /**
   * Calls `listener` with how far it is scrolled, from 0 to 1, at once and after each move, without
   * rendering. Returns the function that ends it. It is the same function on every render.
   */
  subscribe: (listener: (progress: number) => void) => () => void;
}

type Axis = "x" | "y";

/** How far from the start it is, and how far that can be, in px. */
interface Place {
  at: number;
  max: number;
}

interface Scroller {
  read: (axis: Axis) => Place;
  readers: Set<() => void>;
  stop: () => void;
}

/** Zoomed pages stop a fraction of a pixel short, and the browser rounds sizes. */
const SLACK = 1;

/** What a server says, and what holds until the first measure. */
const unknown: ScrollAnswers = {
  atStart: true,
  atEnd: true,
  direction: null,
  overflowing: false,
};

function measure(element: Element, axis: Axis, view: Window | null): Place {
  const style = getComputedStyle(element);
  const reversed =
    style.display.endsWith("flex") &&
    style.flexDirection === (axis === "y" ? "column-reverse" : "row-reverse");
  const rtl = axis === "x" && style.direction === "rtl";
  let size = axis === "y" ? element.clientHeight : element.clientWidth;
  const visual = view?.visualViewport;
  // A phone's address bar that folds away makes the page's window taller than the page knows.
  if (visual) {
    size = Math.max(size, (axis === "y" ? visual.height : visual.width) * visual.scale);
  }
  const max = Math.max(0, (axis === "y" ? element.scrollHeight : element.scrollWidth) - size);
  let at = axis === "y" ? element.scrollTop : element.scrollLeft;
  // From right to left, and in a reversed row or column, the browser counts from 0 down.
  if (rtl !== reversed) at += max;
  if (rtl) at = max - at;
  // iOS goes past both ends and springs back.
  return { at: Math.min(max, Math.max(0, at)), max };
}

const scrollers = new WeakMap<Element, Scroller>();

/** The one listener of a scroller, for all who ask about it. */
function scrollerOf(element: Element): Scroller {
  const known = scrollers.get(element);
  if (known) return known;

  const page = element.ownerDocument;
  const isPage = element === (page.scrollingElement ?? page.documentElement);
  const view = isPage ? page.defaultView : null;
  const from: EventTarget = isPage ? page : element;
  const readers = new Set<() => void>();
  let read: Partial<Record<Axis, Place>> = {};
  let frame = 0;

  const look = () => {
    frame = 0;
    read = {};
    for (const reader of [...readers]) reader();
  };
  const wake = () => {
    frame ||= requestAnimationFrame(look);
  };

  // The box keeps its size when its content grows, so what is in it is watched too.
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(wake);
  const watched = new Set<Node>();
  const content = isPage ? page.body : element;
  const children = new MutationObserver((changes) => {
    if (changes.some(({ type }) => type === "childList")) watchContent();
    wake();
  });
  const watchContent = () => {
    const now = new Set<Node>([element, content, ...content.childNodes]);
    for (const node of watched) {
      if (now.has(node)) continue;
      watched.delete(node);
      if (node instanceof Element) sizes?.unobserve(node);
    }
    for (const node of now) {
      if (watched.has(node)) continue;
      watched.add(node);
      if (node instanceof Element) sizes?.observe(node);
      // Bare text has no size to observe.
      else children.observe(node, { characterData: true });
    }
  };
  children.observe(content, { childList: true });
  watchContent();
  from.addEventListener("scroll", wake, { passive: true });
  view?.addEventListener("resize", wake);

  const scroller: Scroller = {
    readers,
    read(axis) {
      // Between frames the last reading may be old: somebody who comes then looks anew.
      if (frame) read = {};
      read[axis] ??= measure(element, axis, view);
      return read[axis];
    },
    stop() {
      scrollers.delete(element);
      from.removeEventListener("scroll", wake);
      view?.removeEventListener("resize", wake);
      sizes?.disconnect();
      children.disconnect();
      cancelAnimationFrame(frame);
    },
  };
  scrollers.set(element, scroller);
  return scroller;
}

/**
 * Tells whether the page, or an area, is at its start or its end, which way it moves and whether
 * there is more than fits. It renders only when one of these answers changes; for every pixel there
 * is `subscribe`.
 *
 * The area may appear, change or go away later, as long as the component that calls the hook renders
 * when it does.
 */
export function useScrollState({
  target,
  threshold = 8,
  axis = "y",
}: UseScrollStateOptions = {}): UseScrollStateReturn {
  const [answers, setAnswers] = useState(unknown);
  const shown = useRef(unknown);
  const distance = useRef(threshold);
  const progress = useRef<number | undefined>(undefined);
  const listeners = useRef(new Set<(progress: number) => void>());
  const held = useRef<{ element: Element | null; axis: Axis; leave: () => void } | null>(null);

  // No dependencies on purpose: only a look after every render finds an area that came later.
  useEffect(() => {
    distance.current = threshold;
    const element = target
      ? target.current
      : (document.scrollingElement ?? document.documentElement);
    if (held.current?.element === element && held.current.axis === axis) return;
    held.current?.leave();

    const answer = (next: ScrollAnswers, at: number | undefined) => {
      // Compared here: React may render once more for a state that turns out to be the same.
      const said = shown.current;
      if ((Object.keys(next) as (keyof ScrollAnswers)[]).some((key) => next[key] !== said[key])) {
        shown.current = next;
        setAnswers(next);
      }
      if (at === progress.current) return;
      progress.current = at;
      if (at !== undefined) for (const listener of [...listeners.current]) listener(at);
    };
    if (!element) {
      held.current = { element, axis, leave: () => {} };
      answer(unknown, undefined);
      return;
    }

    const scroller = scrollerOf(element);
    let last = scroller.read(axis);
    /** The furthest it got in the present direction: a move the other way is counted from here. */
    let turn = last.at;
    let direction: ScrollAnswers["direction"] = null;
    const look = () => {
      const now = scroller.read(axis);
      const moved = now.at - last.at;
      const grown = now.max - last.max;
      // The browser moves it too, when something above it grows or its end goes away. Nobody scrolled.
      const pushed = grown !== 0 && Math.abs(moved - grown) <= SLACK;
      const cut = grown < 0 && now.max - now.at <= SLACK;
      if (pushed || cut) turn += moved;
      if (direction === "forward") turn = Math.max(turn, now.at);
      if (direction === "back") turn = Math.min(turn, now.at);
      const away = now.at - turn;
      if (away !== 0 && Math.abs(away) >= distance.current) {
        direction = away > 0 ? "forward" : "back";
        turn = now.at;
      }
      last = now;
      answer(
        {
          atStart: now.at <= SLACK,
          atEnd: now.max - now.at <= SLACK,
          direction,
          overflowing: now.max > SLACK,
        },
        now.max > SLACK ? now.at / now.max : 0,
      );
    };
    scroller.readers.add(look);
    held.current = {
      element,
      axis,
      leave() {
        scroller.readers.delete(look);
        if (scroller.readers.size === 0) scroller.stop();
      },
    };
    look();
  });

  useEffect(
    () => () => {
      held.current?.leave();
      held.current = null;
    },
    [],
  );

  const subscribe = useCallback((listener: (progress: number) => void) => {
    // Its own function each time, so that one listener given twice is called twice, and ends twice.
    const call = (at: number) => listener(at);
    listeners.current.add(call);
    if (progress.current !== undefined) call(progress.current);
    return () => {
      listeners.current.delete(call);
    };
  }, []);

  return { ...answers, subscribe };
}
