"use client";

import { type RefObject, useCallback, useEffect, useRef } from "react";
import {
  findScroller,
  pageOf,
  placeInView,
  rangeProgress,
  type ScrollEdge,
} from "../lib/scroll-range.js";
import { useAttach } from "./use-attach.js";

export interface ScrollProgressOptions {
  /**
   * Where the way begins: `"enter"`, `"center"`, `"leave"`, or a share of the way from enter to
   * leave. Default `"enter"`.
   */
  from?: ScrollEdge | undefined;
  /** Where it ends, in the same words. Default `"leave"`. */
  to?: ScrollEdge | undefined;
  /** Which way it scrolls. Default `"y"`. */
  axis?: "x" | "y" | undefined;
  /** Stops the calls. Give it `useReducedMotion()` when the number moves something. Default `false`. */
  disabled?: boolean | undefined;
}

type Reading = [progress: number, offset: number];

/** One use of the hook on one element. */
interface Follower {
  element: Element;
  /** Only measures. `null` when there is nothing new to say. */
  read: () => Reading | null;
  tell: (reading: Reading) => void;
  /** Asks again which box scrolls. */
  move: () => void;
  live: boolean;
}

/** The one set of listeners of a page or a box that scrolls, for all who follow it. */
interface Scroller {
  followers: Set<Follower>;
  stop: () => void;
}

const scrollers = new WeakMap<Element, Scroller>();
const waiting = new Set<Follower>();
/** Those of them whose surroundings changed. */
const unsettled = new Set<Follower>();
let frame = 0;

function wake(follower: Follower, surroundings: boolean): void {
  if (surroundings) unsettled.add(follower);
  waiting.add(follower);
  if (!frame) frame = requestAnimationFrame(look);
}

/** Every box is measured before anybody writes, or each write would cost a layout. */
function look(): void {
  frame = 0;
  const batch = [...waiting];
  waiting.clear();
  for (const follower of unsettled) if (follower.live) follower.move();
  unsettled.clear();
  const readings = batch.map((follower) => (follower.live ? follower.read() : null));
  batch.forEach((follower, i) => {
    const reading = readings[i];
    // A callback before it may have unmounted it.
    if (!reading || !follower.live) return;
    try {
      follower.tell(reading);
    } catch (error) {
      // For the window's error handlers, so that the others still hear of their numbers.
      reportError(error);
    }
  });
}

function scrollerOf(element: Element): Scroller {
  const known = scrollers.get(element);
  if (known) return known;

  const page = element.ownerDocument;
  const isPage = element === pageOf(element);
  const view = isPage ? page.defaultView : null;
  const from: EventTarget = isPage ? page : element;
  const followers = new Set<Follower>();

  const onScroll = ({ target }: Event) => {
    for (const follower of followers) {
      if (target === from) wake(follower, false);
      // A box inside, which had nothing to scroll when we asked, scrolls after all.
      else if ((target as Node).contains(follower.element)) wake(follower, true);
    }
  };
  const onSize = () => {
    for (const follower of followers) wake(follower, true);
  };

  // A box keeps its size when its content grows, so what is in it is watched too.
  const sizes = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(onSize);
  const content = isPage ? page.body : element;
  let watched = new Set<Element>();
  const watch = () => {
    const now = new Set([element, content, ...content.children]);
    for (const old of watched) if (!now.has(old)) sizes?.unobserve(old);
    for (const added of now) if (!watched.has(added)) sizes?.observe(added);
    watched = now;
  };
  const children = new MutationObserver(() => {
    watch();
    onSize();
  });
  children.observe(content, { childList: true });
  watch();
  // Scroll events don't bubble. Capturing hears those of the boxes inside too.
  from.addEventListener("scroll", onScroll, { passive: true, capture: true });
  view?.addEventListener("resize", onSize);

  const scroller: Scroller = {
    followers,
    stop() {
      scrollers.delete(element);
      from.removeEventListener("scroll", onScroll, { capture: true });
      view?.removeEventListener("resize", onSize);
      sizes?.disconnect();
      children.disconnect();
    },
  };
  scrollers.set(element, scroller);
  return scroller;
}

/** Tells `tell` how far `element` is, now and whenever that changes, until the returned function is called. */
function follow(
  element: Element,
  tell: (progress: number, offset: number) => void,
  from: ScrollEdge,
  to: ScrollEdge,
  axis: "x" | "y",
): () => void {
  let box: Element | null = null;
  let scroller: Scroller | undefined;
  let last: Reading | undefined;

  const leave = () => {
    if (!scroller) return;
    scroller.followers.delete(follower);
    if (scroller.followers.size === 0) scroller.stop();
  };
  const follower: Follower = {
    element,
    live: true,
    move() {
      box = findScroller(element, axis);
      const next = scrollerOf(box ?? pageOf(element));
      if (next === scroller) return;
      leave();
      scroller = next;
      next.followers.add(follower);
    },
    read() {
      const place = placeInView(element, box, axis);
      if (!place) return null;
      const progress = rangeProgress(place.box, place.view, from, to);
      const { offset } = place;
      // What is stuck or fixed stays where it is while the page goes on below it.
      const onItsWay = progress > 0 && progress < 1;
      if (last && progress === last[0] && !(onItsWay && offset !== last[1])) return null;
      return [progress, offset];
    },
    tell(reading) {
      last = reading;
      tell(...reading);
    },
  };

  const resized =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(() => wake(follower, true));
  resized?.observe(element);
  follower.move();
  const first = follower.read();
  if (first) follower.tell(first);

  return () => {
    follower.live = false;
    waiting.delete(follower);
    unsettled.delete(follower);
    resized?.disconnect();
    leave();
  };
}

/**
 * Calls `onProgress` with a number from 0 to 1 as the element in `ref` travels through the page's
 * view, or through that of the box it scrolls in: once when it is there, then once a frame at most,
 * and only with something new. It never renders: write the number to the element yourself.
 *
 * `offset` is how far the page or box is from its start, in px.
 */
export function useScrollProgress(
  ref: RefObject<Element | null>,
  onProgress: (progress: number, offset: number) => void,
  { from = "enter", to = "leave", axis = "y", disabled = false }: ScrollProgressOptions = {},
): void {
  const callback = useRef(onProgress);
  // Before the element is attached below, which calls it.
  useEffect(() => {
    callback.current = onProgress;
  });

  const attach = useCallback(
    (element: Element) =>
      disabled
        ? undefined
        : follow(element, (...reading) => callback.current(...reading), from, to, axis),
    [from, to, axis, disabled],
  );
  useAttach(ref, attach);
}
