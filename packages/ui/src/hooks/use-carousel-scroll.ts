"use client";

import { type RefObject, useCallback, useRef, useState } from "react";
import {
  CAROUSEL_SLACK,
  type CarouselRoom,
  type CarouselSpot,
  restsOf,
  slideAt,
  stopsOf,
} from "../lib/carousel-stops.js";
import { useAttach } from "./use-attach.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useStableCallback } from "./use-stable-callback.js";

/** What only the browser knows, once it has laid the slides out. */
export interface CarouselReading {
  /** The slides at which the row stops. One stop means that all of them fit. */
  stops: readonly number[];
  /** Whether each slide fills the view, so that never two of them rest in it. */
  isAlone: boolean;
}

export interface UseCarouselScrollOptions {
  /** The element that scrolls. Its children are the slides, and it has a position of its own. */
  ref: RefObject<HTMLElement | null>;
  /** The slide that shows, counted from 0. You keep it. */
  index: number;
  /** Called with the slide that somebody scrolled to, or whose number is another one now. */
  onIndexChange: (index: number) => void;
  /** Called with how much of the row has been in view, from 0 to 1, at each move. */
  onProgress?: ((share: number) => void) | undefined;
  /** Asked once for each other `index`: whether it shows at once, without a way there. Default: no. */
  isInstant?: (() => boolean) | undefined;
  axis: "x" | "y";
  align: "start" | "center";
  perMove: number | "page";
}

export interface UseCarouselScrollReturn {
  /** `undefined` on a server, and for as long as the row has never been laid out. */
  reading: CarouselReading | undefined;
  /** The slide at which the row came to rest. While it moves, the one from before. */
  settled: number;
  /** Shows a slide. Also the one it is at, from which somebody may have scrolled a little. */
  bring: (index: number, isInstant?: boolean) => void;
  /** Whether this is the slide that shows, whatever its number is by now. */
  isHere: (slide: Element) => boolean;
}

/** The view and all that is in it, in px along the way. When one of them is another, so is the layout. */
interface Extent {
  size: number;
  whole: number;
  /** -1 from right to left, where the browser counts from 0 down. */
  sign: 1 | -1;
}

interface Layout extends Extent, CarouselRoom {
  slides: Element[];
  spots: CarouselSpot[];
  rests: number[];
  /** How far it was scrolled at the last look. */
  at: number;
}

/** How long it is quiet when it has stopped, in ms, in a browser that doesn't say so. */
const QUIET = 120;
/** How long a busy browser may take until a move begins or goes on, and until it says that it is over. */
const PATIENCE = 1000;
/** How long whoever keeps the number may think about it. */
const ANSWER = 500;

function extentOf(view: HTMLElement, axis: "x" | "y"): Extent {
  if (axis === "y") return { size: view.clientHeight, whole: view.scrollHeight, sign: 1 };
  const sign = getComputedStyle(view).direction === "rtl" ? -1 : 1;
  return { size: view.clientWidth, whole: view.scrollWidth, sign };
}
const isSameExtent = (a: Extent, b: Extent) =>
  a.size === b.size && a.whole === b.whole && a.sign === b.sign;

/**
 * Where all slides are, as the browser scrolls: in whole pixels, and without the scale of a dialog that
 * is opening around them.
 */
function readLayout(view: HTMLElement, axis: "x" | "y", align: "start" | "center"): Layout {
  const isRow = axis === "x";
  const extent = extentOf(view, axis);
  const { size, whole, sign } = extent;
  const isTurned = sign < 0;
  const css = getComputedStyle(view);
  const [left, right] = [css.paddingLeft, css.paddingRight];
  const before = Number.parseFloat(isRow ? (isTurned ? right : left) : css.paddingTop) || 0;
  const after = Number.parseFloat(isRow ? (isTurned ? left : right) : css.paddingBottom) || 0;
  const slides = [...view.children];
  const spots = (slides as HTMLElement[]).map((slide) => {
    const from = isRow ? slide.offsetLeft : slide.offsetTop;
    const own = isRow ? slide.offsetWidth : slide.offsetHeight;
    return { start: (isTurned ? size - from - own : from) - before, size: own };
  });
  const room = { room: size - before - after, max: Math.max(0, whole - size) };
  const rests = restsOf(spots, room, align);
  const at = sign * (isRow ? view.scrollLeft : view.scrollTop);
  return { ...extent, ...room, slides, spots, rests, at };
}

const isSame = (a: Layout, b: Layout) =>
  isSameExtent(a, b) &&
  a.room === b.room &&
  a.slides.length === b.slides.length &&
  a.slides.every((slide, at) => slide === b.slides[at] && a.rests[at] === b.rests[at]);

/**
 * Keeps a row of slides, which the browser scrolls, in step with a number, both ways. It only ever
 * scrolls the row itself, never the page around it.
 */
export function useCarouselScroll({
  ref,
  index,
  onIndexChange,
  onProgress,
  isInstant,
  axis,
  align,
  perMove,
}: UseCarouselScrollOptions): UseCarouselScrollReturn {
  const isStill = useReducedMotion();
  const [reading, setReading] = useState<CarouselReading>();
  const [settled, setSettled] = useState(index);
  const layout = useRef<Layout | undefined>(undefined);
  /** The slide that is in its place, or on the way there. None before the first look. */
  const here = useRef<number | undefined>(undefined);
  /** Whether it is on the way to `here`: what it comes past doesn't count. */
  const isRiding = useRef(false);
  /** Whether something moves it. It is put nowhere else then. */
  const isMoving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Goes back, when whoever keeps the number has said no to the slide that somebody scrolled to. */
  const obey = useRef<(() => void) | undefined>(undefined);

  const placeOf = (view: HTMLElement, { sign }: Layout) =>
    sign * (axis === "x" ? view.scrollLeft : view.scrollTop);
  const scrollTo = (view: HTMLElement, { sign }: Layout, to: number, behavior: ScrollBehavior) =>
    view.scrollTo?.({ [axis === "x" ? "left" : "top"]: sign * to, behavior });

  /** Whether it is where it was to go. */
  const isThere = () => {
    const now = layout.current;
    return !now || Math.abs((now.rests[here.current ?? 0] ?? 0) - now.at) <= CAROUSEL_SLACK;
  };

  const look = () => {
    const [view, now] = [ref.current, layout.current];
    if (!view || !now) return;
    now.at = placeOf(view, now);
    onProgress?.(Math.min(1, Math.max(0, (now.at + now.room) / (now.max + now.room))));
    if (isRiding.current) return;
    const slide = slideAt(now.rests, now.at, here.current ?? 0);
    if (slide === here.current) return;
    here.current = slide;
    onIndexChange(slide);
  };

  /** It is no longer on its way: it got there, or somebody took hold of it. */
  const release = useStableCallback(() => {
    if (isRiding.current && ref.current) ref.current.style.scrollSnapType = "";
    isRiding.current = false;
  });

  const settle = useStableCallback(() => {
    clearTimeout(timer.current);
    const [view, now, wasRiding] = [ref.current, layout.current, isRiding.current];
    release();
    isMoving.current = false;
    look();
    if (here.current === undefined) return;
    setSettled(here.current);
    // Something else moved it on its way, where nothing snapped, and no browser makes up for that.
    if (wasRiding && view && now && !isThere()) {
      const rest = now.rests[here.current] ?? 0;
      if (getComputedStyle(view).scrollSnapType !== "none") scrollTo(view, now, rest, "smooth");
    }
    if (here.current !== index) timer.current = setTimeout(() => obey.current?.(), ANSWER);
  });

  const wait = (ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(settle, ms);
  };

  const setOut = (view: HTMLElement, now: Layout, rest: number) => {
    scrollTo(view, now, rest, "smooth");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // It hasn't moved at all.
      scrollTo(view, now, rest, "instant");
      settle();
    }, PATIENCE);
  };

  const bring: UseCarouselScrollReturn["bring"] = useStableCallback((to, atOnce = false) => {
    const [view, now] = [ref.current, layout.current];
    here.current = to;
    const rest = now?.rests[Math.min(to, now.rests.length - 1)];
    if (!view || !now || rest === undefined) {
      settle();
      return;
    }
    if (atOnce || isStill || Math.abs(rest - placeOf(view, now)) <= CAROUSEL_SLACK) {
      scrollTo(view, now, rest, "instant");
      settle();
      return;
    }
    isRiding.current = true;
    isMoving.current = true;
    // Safari would stop at the first slide on the way.
    view.style.scrollSnapType = "none";
    setOut(view, now, rest);
  });

  /** Other slides, or another room for them. */
  const refresh = useStableCallback(() => {
    const view = ref.current;
    if (!view) return;
    const before = layout.current;
    const now = readLayout(view, axis, align);
    // In a closed tab it has no size, and what is still loading has no slides. It comes back to where
    // it was.
    if (now.room <= 0 || now.slides.length === 0) {
      layout.current = undefined;
      return;
    }
    const stops = stopsOf(now.spots, now.rests, now, perMove);
    const isAlone = now.spots.every(({ size }) => size >= now.room - CAROUSEL_SLACK);
    setReading((last) =>
      last?.isAlone === isAlone && String(last.stops) === String(stops) ? last : { stops, isAlone },
    );
    if (before && isSame(before, now)) return;
    layout.current = now;
    // Somebody swiped before the page woke up, or came back to it.
    if (here.current === undefined && now.at > CAROUSEL_SLACK) {
      settle();
      return;
    }

    // The slide that was here stays, also when others have come before it.
    const was = here.current ?? index;
    const slide = before?.slides[was];
    const place = slide ? now.slides.indexOf(slide) : -1;
    const to = place < 0 ? Math.min(was, now.slides.length - 1) : place;
    here.current = to;
    const rest = now.rests[to] ?? 0;
    if (isRiding.current) setOut(view, now, rest);
    else {
      let goal = rest;
      if (before && place >= 0 && Math.abs(before.at - (before.rests[was] ?? 0)) > CAROUSEL_SLACK) {
        // Somebody is moving it, or nothing snaps: the slide keeps its place in the view.
        const moved = (now.spots[to]?.start ?? 0) - (before.spots[was]?.start ?? 0);
        goal = (isMoving.current ? now.at : before.at) + moved;
      }
      if (Math.abs(goal - now.at) > CAROUSEL_SLACK) scrollTo(view, now, goal, "instant");
      if (!isMoving.current) settle();
    }
    if (to !== was) onIndexChange(to);
  });

  const onScroll = useStableCallback((saysEnd: boolean) => {
    const [view, now] = [ref.current, layout.current];
    if (view && now && !isSameExtent(extentOf(view, axis), now)) {
      // Nobody has scrolled: the browser did, as the room is another one.
      refresh();
      return;
    }
    isMoving.current = true;
    look();
    // A finger may lie still on it for a while, which the browser knows, where it says so. And one that
    // has a lot to do may stand still on the way.
    wait((isRiding.current ? isThere() : !saysEnd) ? QUIET : PATIENCE);
  });
  const onWheel = useStableCallback(({ deltaX, deltaY }: WheelEvent) => {
    // Not one that moves the page.
    if (Math.abs(deltaX) > Math.abs(deltaY) === (axis === "x")) release();
  });
  const onScrollEnd = useStableCallback(() => {
    // Or it is the end of a way that another one has taken over.
    if (!isRiding.current || isThere()) settle();
  });

  useIsomorphicLayoutEffect(() => {
    refresh();
  }, [refresh, axis, align, perMove]);

  /** The number at the last look: the first one is `refresh`'s, which may have found another slide. */
  const told = useRef(index);
  const showsAtOnce = useStableCallback(() => isInstant?.() ?? false);
  useIsomorphicLayoutEffect(() => {
    obey.current = () => {
      if (here.current !== index) bring(index);
    };
    if (index === told.current) return;
    told.current = index;
    const atOnce = showsAtOnce();
    if (here.current !== index) bring(index, atOnce);
  }, [index, showsAtOnce, bring]);

  const attach = useCallback(
    (view: HTMLElement) => {
      const heard = new AbortController();
      const how = { passive: true, signal: heard.signal };
      const saysEnd = "onscrollend" in view;
      view.addEventListener("scroll", () => onScroll(saysEnd), how);
      view.addEventListener("scrollend", onScrollEnd, how);
      view.addEventListener("touchstart", release, how);
      view.addEventListener("wheel", onWheel, how);

      let sizes: ResizeObserver | undefined;
      const watch = () => {
        sizes?.disconnect();
        if (typeof ResizeObserver === "undefined") return;
        sizes = new ResizeObserver(refresh);
        for (const each of [view, ...view.children]) sizes.observe(each);
      };
      const slides = new MutationObserver(() => {
        watch();
        refresh();
      });
      slides.observe(view, { childList: true });
      watch();
      return () => {
        heard.abort();
        sizes?.disconnect();
        slides.disconnect();
        clearTimeout(timer.current);
      };
    },
    [onScroll, onScrollEnd, onWheel, release, refresh],
  );
  useAttach(ref, attach);

  const isHere = useCallback(
    (slide: Element) => layout.current?.slides[here.current ?? -1] === slide,
    [],
  );
  return { reading, settled, bring, isHere };
}
