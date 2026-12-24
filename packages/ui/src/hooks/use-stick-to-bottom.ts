"use client";

import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";

export interface UseStickToBottomOptions {
  /** `false` never moves the view, and still says whether the end is in view. Default `true`. */
  enabled?: boolean | undefined;
  /** How far from the end, in px, still counts as being there. Default `48`. */
  threshold?: number | undefined;
}

export interface ScrollToEndOptions {
  /** Default `"smooth"`. With reduced motion it is always at once. */
  behavior?: ScrollBehavior | undefined;
}

export interface UseStickToBottomReturn {
  /** For the element that scrolls. */
  viewportRef: RefCallback<HTMLElement>;
  /** For the element in it that grows. */
  contentRef: RefCallback<HTMLElement>;
  /** Whether the end is in view, or nearly. `true` on a server. */
  atEnd: boolean;
  /** Whether the end will be kept in view. `false` once the reader has scrolled away. */
  following: boolean;
  /** Goes to the end and follows again. The same function on every render. */
  scrollToEnd: (options?: ScrollToEndOptions) => void;
}

interface Answers {
  atEnd: boolean;
  following: boolean;
}

/** Zoomed pages stop a fraction of a pixel short. */
const SLACK = 1;
/** How long after a key the scrolling it causes may begin, in ms. */
const KEY_TIME = 500;
/** Tab too: it brings what it focuses into view. */
const scrollKeys = new Set(["ArrowUp", "PageUp", "Home", " ", "Tab"]);

const distanceOf = ({ scrollHeight, clientHeight, scrollTop }: HTMLElement) =>
  scrollHeight - clientHeight - scrollTop;

/** Whether a move towards the start that begins on `target` moves the viewport, and not a box inside it. */
function canMoveUp(viewport: HTMLElement, target: EventTarget | null): boolean {
  let element = target instanceof Element ? target : null;
  for (; element && element !== viewport; element = element.parentElement) {
    if (element.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(element).overflowY)) {
      return false;
    }
  }
  return viewport.scrollTop > 0;
}

function hasSelection(viewport: HTMLElement): boolean {
  const root = viewport.getRootNode();
  // In a shadow root Chrome tells only the root itself what is selected in it.
  const from = "getSelection" in root ? (root as Document) : viewport.ownerDocument;
  const selection = from.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return false;
  return selection.getRangeAt(0).intersectsNode(viewport);
}

function createFollower(publish: (answers: Answers) => void) {
  let viewport: HTMLElement | null = null;
  let former: HTMLElement | undefined;
  let content: HTMLElement | null = null;
  let enabled = true;
  let threshold = 48;
  /** Whether the reader is content to be at the end. Kept while it isn't enabled, too. */
  let holds = true;
  /** A text is selected, and the view goes on when it no longer is. */
  let owes = false;
  let said: Answers = { atEnd: true, following: true };
  /** What was there at the last look. */
  let seen = { top: 0, height: 0, room: 0 };
  let pressed = false;
  let keyAt = Number.NEGATIVE_INFINITY;
  let touchY: number | undefined;
  let detach: (() => void) | undefined;
  let sizes: ResizeObserver | undefined;

  const say = () => {
    const atEnd = !viewport || distanceOf(viewport) <= threshold;
    const following = enabled && holds;
    if (atEnd === said.atEnd && following === said.following) return;
    said = { atEnd, following };
    publish(said);
  };
  const remember = () => {
    if (!viewport) return;
    const { scrollTop: top, scrollHeight: height, clientHeight: room } = viewport;
    seen = { top, height, room };
  };
  const go = (behavior: ScrollBehavior) => {
    if (!viewport) return;
    const top = viewport.scrollHeight;
    // Not every environment can (jsdom, for one).
    if (typeof viewport.scrollTo === "function") viewport.scrollTo({ top, behavior });
    else viewport.scrollTop = top;
  };
  /** Goes on to the end when it should. At once: smooth scrolling that begins anew for each word never arrives. */
  const keep = () => {
    owes = false;
    if (!viewport || !enabled || !holds || distanceOf(viewport) <= 0) return;
    if (!hasSelection(viewport)) go("instant");
    // The end has gone meanwhile. To jump there when the selection goes would lose the reader's place.
    else if (distanceOf(viewport) > threshold) holds = false;
    else owes = true;
  };

  const resized = () => {
    // In a closed tab it has no size, and the reader's place in it is still theirs.
    if (!viewport?.clientHeight) return;
    // Everything fits, as after a chat was cleared: there is nowhere else to be.
    if (viewport.scrollHeight - viewport.clientHeight <= SLACK) holds = true;
    keep();
    remember();
    say();
  };
  const letGo = () => {
    holds = false;
    say();
  };
  const scrolled = () => {
    if (!viewport?.clientHeight) return;
    const moved = viewport.scrollTop - seen.top;
    const distance = distanceOf(viewport);
    const isSame = seen.height === viewport.scrollHeight && seen.room === viewport.clientHeight;
    if (moved > 0 && distance <= threshold) holds = true;
    // The browser moves it as well, when what is in it gets smaller. So while the sizes change, going up
    // counts only if the reader does something. While they don't, they may have searched in the page.
    if (moved < 0) {
      const isReader = isSame || pressed || performance.now() - keyAt < KEY_TIME;
      if (distance > SLACK) holds &&= !isReader;
      // iOS goes past the end and springs back, which is no news.
      else if (!isSame) holds = true;
    }
    remember();
    say();
  };

  const listen = (element: HTMLElement) => {
    const page = element.ownerDocument;
    const ends = new AbortController();
    const on = <Type extends keyof DocumentEventMap>(
      from: Document | HTMLElement,
      type: Type,
      listener: (event: DocumentEventMap[Type]) => void,
    ) =>
      from.addEventListener(type, listener as EventListener, {
        passive: true,
        // On the page before anybody can stop them.
        capture: from === page,
        signal: ends.signal,
      });

    on(element, "scroll", scrolled);
    // At once, and not when the scrolling arrives: a word that comes in between would undo it.
    on(element, "wheel", (event) => {
      // With Ctrl it is a pinch, which zooms.
      if (event.deltaY >= 0 || event.ctrlKey || event.defaultPrevented) return;
      if (canMoveUp(element, event.target)) letGo();
    });
    on(element, "touchstart", ({ touches }) => {
      touchY = touches.length === 1 ? touches[0]?.clientY : undefined;
    });
    on(element, "touchmove", ({ touches, target }) => {
      const y = touches[0]?.clientY;
      if (touchY === undefined || y === undefined || touches.length > 1) return;
      // A finger that rests trembles.
      if (y - touchY > 4 && canMoveUp(element, target)) letGo();
      // From the furthest point on, so that turning round counts at once.
      if (y < touchY) touchY = y;
    });
    // On the page: the scrollbar may be one of the app's own beside the viewport, and a browser scrolls
    // what was pressed last, wherever the focus is.
    on(page, "keydown", ({ key }) => {
      if (scrollKeys.has(key)) keyAt = performance.now();
    });
    on(page, "pointerdown", ({ pointerType }) => {
      pressed = pointerType === "mouse";
    });
    const release = () => {
      pressed = false;
    };
    on(page, "pointerup", release);
    on(page, "pointercancel", release);
    // Chrome says nothing when a scrollbar is let go: the next move tells.
    on(page, "pointermove", ({ buttons }) => {
      if (buttons === 0) release();
    });
    on(page, "selectionchange", () => {
      if (!owes) return;
      keep();
      remember();
      say();
    });
    return () => ends.abort();
  };

  const watch = (element: HTMLElement | null) => {
    if (!element || typeof ResizeObserver === "undefined") return;
    sizes ??= new ResizeObserver(resized);
    sizes.observe(element);
  };
  const unwatch = (element: HTMLElement | null) => {
    if (element) sizes?.unobserve(element);
  };

  return {
    viewportRef(element: HTMLElement | null) {
      if (element === viewport) return;
      unwatch(viewport);
      detach?.();
      detach = undefined;
      viewport = element;
      if (!element) return;
      // Another one opens at its end. A ref written in the render gives the same one again and again.
      if (element !== former) holds = true;
      former = element;
      pressed = false;
      watch(element);
      detach = listen(element);
    },
    contentRef(element: HTMLElement | null) {
      if (element === content) return;
      unwatch(content);
      content = element;
      watch(element);
    },
    set(next: { enabled: boolean; threshold: number }) {
      // Whoever turns it on in the middle of a text stays there. That is asked of the last look: this
      // render may have brought the first line of what is to come.
      if (next.enabled && !enabled) holds = seen.height - seen.room - seen.top <= next.threshold;
      enabled = next.enabled;
      threshold = next.threshold;
      keep();
      remember();
      say();
    },
    scrollToEnd(behavior: ScrollBehavior) {
      holds = true;
      go(behavior);
      say();
    },
  };
}

/**
 * Keeps an area that scrolls at its end while it grows, for a chat, a log or a terminal. It lets go when
 * the reader scrolls up, and follows again when they are back at the end. Neither its own scrolling nor
 * a page that grows is taken for the reader's.
 *
 * Put `viewportRef` on the element that scrolls and `contentRef` on the one in it that grows. It opens
 * at the end, before the browser paints.
 */
export function useStickToBottom({
  enabled = true,
  threshold = 48,
}: UseStickToBottomOptions = {}): UseStickToBottomReturn {
  const still = useReducedMotion();
  const calm = useRef(still);
  const [answers, setAnswers] = useState<Answers>({ atEnd: true, following: enabled });
  const [follower] = useState(() => createFollower(setAnswers));

  useEffect(() => {
    calm.current = still;
  }, [still]);
  // Before the paint, so that nobody sees it at its start.
  useIsomorphicLayoutEffect(() => {
    follower.set({ enabled, threshold });
  }, [follower, enabled, threshold]);

  const scrollToEnd = useCallback(
    ({ behavior = "smooth" }: ScrollToEndOptions = {}) => {
      follower.scrollToEnd(calm.current ? "instant" : behavior);
    },
    [follower],
  );

  return {
    viewportRef: follower.viewportRef,
    contentRef: follower.contentRef,
    ...answers,
    scrollToEnd,
  };
}
