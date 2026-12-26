"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { mediaStore } from "../lib/media-store.js";
import {
  findScroller,
  pageOf,
  placeInView,
  rangeProgress,
  type ScrollEdge,
} from "../lib/scroll-range.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { useScrollProgress } from "./use-scroll-progress.js";

export interface ScrollAnimationOptions {
  /**
   * The element whose place counts. Default the animated one. What is inside something sticky names
   * the tall element around that, since a stuck element doesn't move.
   */
  subject?: RefObject<Element | null> | undefined;
  /** Where the first keyframe stands: `"enter"`, `"center"`, `"leave"` or a share of the way. Default `"enter"`. */
  from?: ScrollEdge | undefined;
  /** Where the last one does, in the same words. Default `"leave"`. */
  to?: ScrollEdge | undefined;
  /** An easing over the whole way, as CSS writes it. Default `"linear"`: it follows the finger. */
  easing?: string | undefined;
  /** Which way the page or box scrolls. Default `"y"`. */
  axis?: "y" | "x" | undefined;
  /** Takes the animation away. Default `false`. */
  disabled?: boolean | undefined;
}

type Timeline = AnimationTimeline & { source: Element | null };
/** Written out, because the types of older TypeScripts lack it, as Firefox lacks the thing. */
type TimelineClass = new (options: {
  subject: Element;
  axis: "x" | "y";
  inset: string;
}) => Timeline;
const timelineClass = () => (globalThis as { ViewTimeline?: TimelineClass }).ViewTimeline;
const lacksTimeline = () => !timelineClass();

/** The length of the animation that a script winds, in ms. Any would do. */
const LENGTH = 1000;

const shares = { enter: 0, center: 0.5, leave: 1 };
const rangeAt = (edge: ScrollEdge) =>
  `cover ${(typeof edge === "number" ? edge : shares[edge]) * 100}%`;

/**
 * The browser's own timeline for `subject`, if it goes by the box that people scroll. It takes the
 * nearest one that cuts off what doesn't fit, and a card with `overflow: hidden` never scrolls.
 */
function ownTimeline(subject: Element, axis: "x" | "y"): Timeline | undefined {
  const ViewTimeline = timelineClass();
  if (!ViewTimeline) return undefined;
  // By itself it leaves out the scroll-padding, which a page has below a bar, and placeInView doesn't.
  const timeline = new ViewTimeline({ subject, axis, inset: "0px" });
  const scroller = findScroller(subject, axis) ?? pageOf(subject);
  return timeline.source === scroller ? timeline : undefined;
}

/**
 * Plays keyframes by scrolling: the first at `from`, the last at `to`, back and forth. The browser
 * does it without our script where it can. Otherwise the script winds the same animation, once a frame.
 *
 * The keyframes are compared by value, so they may be written in the render. The element keeps its own
 * layout without a script, on paper and with reduced motion, so its own styles are the finished thing.
 */
export function useScrollAnimation(
  ref: RefObject<HTMLElement | null>,
  keyframes: Keyframe[],
  {
    subject,
    from = "enter",
    to = "leave",
    easing = "linear",
    axis = "y",
    disabled = false,
  }: ScrollAnimationOptions = {},
): void {
  const reduced = useReducedMotion();
  const still = disabled || reduced;
  const [scripted, setScripted] = useState(lacksTimeline);
  /** The animation that the script winds. */
  const wound = useRef<Animation | null>(null);
  const frames = JSON.stringify(keyframes);

  const play = useCallback(
    (element: HTMLElement, target: Element) => {
      if (still || !element.animate) return undefined;
      let animation: Animation | undefined;
      let own = false;

      const stop = () => {
        animation?.cancel();
        animation = undefined;
        wound.current = null;
      };
      const start = () => {
        const timeline = ownTimeline(target, axis);
        own = timeline !== undefined;
        setScripted(!own);
        const options: KeyframeAnimationOptions & { rangeStart?: string; rangeEnd?: string } = {
          fill: "both",
          easing,
          ...(timeline
            ? { timeline, rangeStart: rangeAt(from), rangeEnd: rangeAt(to) }
            : { duration: LENGTH }),
        };
        animation = element.animate(JSON.parse(frames), options);
        if (own) return;
        animation.pause();
        const place = placeInView(target, findScroller(target, axis), axis);
        animation.currentTime = place
          ? rangeProgress(place.box, place.view, from, to) * LENGTH
          : LENGTH;
        wound.current = animation;
      };

      const paper = mediaStore("print");
      const onPaper = () => {
        stop();
        if (!paper.matches()) start();
      };
      onPaper();
      const unsubscribe = paper.subscribe(onPaper);

      // Another box may scroll once pictures and fonts have come.
      const sizes =
        typeof ResizeObserver === "undefined"
          ? undefined
          : new ResizeObserver(() => {
              if (animation && (ownTimeline(target, axis) !== undefined) !== own) onPaper();
            });
      for (const box of [target, findScroller(target, axis), element.ownerDocument.body]) {
        if (box) sizes?.observe(box);
      }
      return () => {
        unsubscribe();
        sizes?.disconnect();
        stop();
      };
    },
    [still, frames, from, to, easing, axis],
  );

  // As useAttach does it, for two elements: a new `render` tag replaces either without a word.
  const held = useRef<{
    element: HTMLElement | null;
    target: Element | null;
    play: unknown;
    stop: (() => void) | undefined;
  } | null>(null);
  useEffect(() => {
    const element = ref.current;
    const target = (subject ?? ref).current;
    const now = held.current;
    if (now?.element === element && now.target === target && now.play === play) return;
    now?.stop?.();
    held.current = {
      element,
      target,
      play,
      stop: element && target ? play(element, target) : undefined,
    };
  });
  useEffect(
    () => () => {
      held.current?.stop?.();
      held.current = null;
    },
    [],
  );

  // After the effect above, which makes the animation that this one winds.
  useScrollProgress(
    subject ?? ref,
    (progress) => {
      if (wound.current) wound.current.currentTime = progress * LENGTH;
    },
    { from, to, axis, disabled: still || !scripted },
  );
}
