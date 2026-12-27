"use client";

import { cn } from "cn";
import {
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { findScroller, pageOf, placeInView } from "../../lib/scroll-range.js";

type Axis = "x" | "y";

export interface ScrollProgressOwnProps {
  /**
   * An area that scrolls, or an article: then it is full as soon as the article's end can be seen, so
   * that the comments below don't count. Default: the page.
   */
  target?: RefObject<Element | null> | undefined;
  /** Which way it scrolls. Default "y". */
  axis?: Axis | undefined;
  /** "line" is one bar, "steps" one for each of `sections`, "ring" goes round what is in it. Default "line". */
  variant?: "line" | "ring" | "steps" | undefined;
  /** For the variant "steps": the ids of the headings or sections, in their order. */
  sections?: readonly string[] | undefined;
  /**
   * "top" sticks below what sticks above it: put it first in what scrolls, or last in a header.
   * "bottom" sticks to the lower edge: put it last. "inline" stays where it is, as a ring always
   * does. Default "top".
   */
  edge?: "top" | "bottom" | "inline" | undefined;
  /** How thick it is: 2 or 4px. Default "sm". */
  size?: "sm" | "md" | undefined;
  /** "glow" is a gradient of the theme's lights with a shine at its tip. Default "primary". */
  tone?: "primary" | "glow" | undefined;
  /** What it measures, such as "Read". Makes it a progress bar for screen readers. Default: decoration. */
  label?: string | undefined;
  /** What the ring goes round: a round button, or a number. */
  children?: ReactNode | undefined;
}
export type ScrollProgressProps = ScrollProgressOwnProps & PartProps<"div">;

/** A stretch of the way, in px from the scroller's start. */
type Stretch = readonly [from: number, to: number];

/** Written out, because the types of older TypeScripts lack it, as Firefox lacks the thing. */
type TimelineClass = new (options: { source: Element; axis: Axis }) => AnimationTimeline;

/** The length of the animation that a script winds, in ms. Any would do. */
const LENGTH = 1000;

/** The area itself, or what an article scrolls in. */
function scrollerFor(target: Element, axis: Axis): Element {
  const style = getComputedStyle(target);
  const overflow = axis === "y" ? style.overflowY : style.overflowX;
  if (overflow === "auto" || overflow === "scroll") return target;
  return findScroller(target, axis) ?? pageOf(target);
}

/**
 * How far it is scrolled, the stretch that is read, and the one that fills each bar. `null` when there
 * is nothing to scroll for.
 */
function measure(scroller: Element, target: Element, axis: Axis, sections: readonly string[]) {
  const isPage = scroller === pageOf(scroller);
  const down = axis === "y";
  const place = (element: Element | null) => {
    const found = element && placeInView(element, isPage ? null : scroller, axis);
    return found && { at: found.offset + found.box.start - found.view.start, size: found.box.size };
  };

  let room = down ? scroller.clientHeight : scroller.clientWidth;
  // A phone's address bar that folds away shows more than the page knows of.
  const shown = isPage ? scroller.ownerDocument.defaultView?.visualViewport : undefined;
  if (shown) room = Math.max(room, (down ? shown.height : shown.width) * shown.scale);
  const length = down ? scroller.scrollHeight : scroller.scrollWidth;
  const all = target === scroller ? { at: 0, size: length } : place(target);
  if (!all) return null;

  // A pixel early: zoomed pages stop a fraction short of their end.
  const end = Math.min(all.at + all.size, length) - room - 1;
  if (end <= 0) return null;
  const start = Math.max(0, Math.min(all.at, end - 1));

  // What is read moves down the view from its upper edge to its lower one, or the last sections, which
  // never get to the upper edge, would never be read.
  const readAt = (at: number) => {
    const share = Math.min(1, Math.max(0, (at - all.at) / (all.size || 1)));
    return start + share * (end - start);
  };
  let next = end;
  const bars = [...sections].reverse().map((id): Stretch => {
    const found = place(scroller.ownerDocument.getElementById(id));
    const from = found ? Math.min(next, readAt(found.at)) : next;
    const bar: Stretch = [Math.min(from, next - 1), next];
    next = from;
    return bar;
  });
  return {
    // From right to left it counts down from 0. Above its start iOS goes on, and springs back.
    offset: down ? Math.max(0, scroller.scrollTop) : Math.abs(scroller.scrollLeft),
    read: [start, end] as Stretch,
    bars: bars.reverse(),
  };
}

const shareOf = (offset: number, [from, to]: Stretch) =>
  Math.min(1, Math.max(0, (offset - from) / (to - from)));

/** Empty until its animation says how full it is. */
const fills = {
  bar: "block h-full rounded-full [translate:-100%] forced-colors:bg-[Highlight] forced-colors:bg-none",
  ring: "[stroke-dashoffset:1] forced-colors:stroke-[Highlight]",
};
const frames: Record<keyof typeof fills, Keyframe[]> = {
  bar: [{ translate: "-100%" }, { translate: "0%" }],
  ring: [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
};
const tones = {
  primary: "bg-primary",
  glow: [
    "bg-[linear-gradient(to_right,var(--glow-1,var(--primary)),color-mix(in_oklab,var(--glow-2,var(--primary))_calc(85%_+_15%_*_var(--glow-dark,0)),var(--foreground)),color-mix(in_oklab,var(--glow-3,var(--primary))_calc(70%_+_30%_*_var(--glow-dark,0)),var(--foreground)))]",
    // It ends at the tip and not beyond, where the end of the bar would cut it off.
    // Physical sides: right-0. From right to left the whole bar is mirrored, and the tip with it.
    "after:absolute after:-inset-y-1.5 after:right-0 after:w-[min(2.5rem,100%)] after:bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--glow-3,var(--primary))_calc(45%_+_35%_*_var(--glow-dark,0)),transparent),transparent)] forced-colors:after:hidden",
  ].join(" "),
};
const places = {
  // Without a height of its own it moves nothing on the page.
  top: "pointer-events-none z-30 h-0 [position:sticky] top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))]",
  bottom:
    "pointer-events-none z-30 h-0 [position:sticky] bottom-[max(var(--glowyx-inset-bottom,0px),env(safe-area-inset-bottom,0px))]",
  inline: "relative",
};

/**
 * Shows how far one has read: a line, a ring, or a short bar for each section. It is hidden while there
 * is nothing to scroll.
 */
export const ScrollProgress = forwardRef<HTMLElement, ScrollProgressProps>(function ScrollProgress(
  {
    target,
    axis = "y",
    variant = "line",
    sections,
    edge = "top",
    size = "sm",
    tone = "primary",
    label,
    children,
    ...props
  },
  ref,
) {
  const lights = useId();
  const track = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const [element, setElement] = useState<Element | null>(null);
  const [scroller, setScroller] = useState<Element | null>(null);
  const [scrolls, setScrolls] = useState(false);
  const area = useMemo(() => ({ current: scroller }), [scroller]);
  const { overflowing, subscribe } = useScrollState({ target: area, axis });
  const kind = variant === "ring" ? "ring" : "bar";
  const ids = variant === "steps" ? (sections ?? []) : [];
  const names = ids.join(" ");

  // After every render: only so is an article found that came later, or in place of another one. The same
  // answer renders nothing.
  // eslint-disable-next-line -- it settles at once, since neither of the two depends on it
  useEffect(() => {
    const found = target ? target.current : pageOf(document.documentElement);
    setElement(found);
    setScroller(found && scrollerFor(found, axis));
  });

  useEffect(() => {
    const box = track.current;
    if (!scroller || !element || !box || !overflowing) return;
    const bars = [...box.querySelectorAll("[data-slot=scroll-progress-fill]")];
    const Timeline = (globalThis as { ScrollTimeline?: TimelineClass }).ScrollTimeline;
    const timeline = Timeline && new Timeline({ source: scroller, axis });
    const drawn: { stretch: Stretch; animation: Animation }[] = [];
    let shown: boolean | undefined;

    const draw = (bar: Element, stretch: Stretch, i: number) => {
      const before = drawn[i];
      if (before && stretch.every((at, side) => Math.abs(at - (before.stretch[side] ?? 0)) <= 1)) {
        return before.animation;
      }
      const { translate, strokeDashoffset } = getComputedStyle(bar);
      const options = timeline
        ? { timeline, rangeStart: `${stretch[0]}px`, rangeEnd: `${stretch[1]}px` }
        : { duration: LENGTH };
      const animation = bar.animate(frames[kind], { fill: "both", ...options });
      if (!timeline) animation.pause();
      before?.animation.cancel();
      // Content that comes late makes the way longer: it goes back a little, and not in a jump. Without
      // a last keyframe it ends wherever the scrolling has got to.
      if (before && !still) {
        const now = kind === "ring" ? { strokeDashoffset } : { translate };
        bar.animate([{ ...now, offset: 0 }], { duration: 200, easing: "ease-out" });
      }
      drawn[i] = { stretch, animation };
      return animation;
    };

    const look = () => {
      const way = measure(scroller, element, axis, names ? names.split(" ") : []);
      if (shown !== !!way) {
        shown = !!way;
        setScrolls(shown);
      }
      if (!way) return;
      const { offset, read } = way;
      bars.forEach((bar, i) => {
        const stretch = way.bars[i] ?? read;
        const animation = draw(bar, stretch, i);
        // Where the browser doesn't draw it by itself.
        if (!timeline) animation.currentTime = shareOf(offset, stretch) * LENGTH;
      });
      // Never 100 before the end.
      if (label) box.setAttribute("aria-valuenow", `${Math.floor(shareOf(offset, read) * 100)}`);
    };

    const stop = subscribe(look);
    // An article may grow, or begin to scroll in a box, while the page stands still.
    const sizes = new ResizeObserver(() => {
      setScroller(scrollerFor(element, axis));
      look();
    });
    sizes.observe(element);
    return () => {
      stop();
      sizes.disconnect();
      for (const { animation } of drawn) animation.cancel();
    };
  }, [element, scroller, overflowing, axis, kind, names, label, still, subscribe]);

  const fill = "scroll-progress-fill";
  return usePart(
    "div",
    "scroll-progress",
    kind === "ring"
      ? cn(
          "relative inline-grid aspect-square min-h-6 place-items-center",
          size === "sm" ? "p-1" : "p-1.5",
        )
      : cn("w-full", places[edge]),
    {
      ...props,
      children: (
        <>
          <div
            ref={track}
            data-slot="scroll-progress-track"
            // The number is written straight to the element: nothing renders on the way.
            {...(label
              ? {
                  role: "progressbar",
                  "aria-label": label,
                  "aria-valuemin": 0,
                  "aria-valuemax": 100,
                  "aria-valuenow": 0,
                }
              : { "aria-hidden": true })}
            style={ids.length > 1 ? { columnGap: `min(0.25rem, ${25 / ids.length}%)` } : undefined}
            className={cn(
              "print:hidden",
              !(overflowing && scrolls) && "invisible",
              kind === "ring"
                ? "pointer-events-none absolute inset-0"
                : cn(
                    "flex w-full",
                    size === "sm"
                      ? "h-(--glowyx-scroll-progress-height,--spacing(0.5))"
                      : "h-(--glowyx-scroll-progress-height,--spacing(1))",
                    edge !== "inline" && "absolute inset-x-0",
                    edge === "top" && "top-0",
                    edge === "bottom" && "bottom-0",
                  ),
            )}
          >
            {kind === "ring" ? (
              <svg
                aria-hidden="true"
                data-slot="scroll-progress-ring"
                fill="none"
                strokeWidth={size === "sm" ? 2 : 4}
                className={cn(
                  "absolute -rotate-90 overflow-visible",
                  size === "sm"
                    ? "inset-px size-[calc(100%-2px)]"
                    : "inset-0.5 size-[calc(100%-4px)]",
                )}
              >
                {tone === "glow" && (
                  <linearGradient id={lights}>
                    <stop stopColor="var(--glow-1, var(--primary))" />
                    <stop offset="0.5" stopColor="var(--glow-2, var(--primary))" />
                    <stop offset="1" stopColor="var(--glow-3, var(--primary))" />
                  </linearGradient>
                )}
                <circle
                  cx="50%"
                  cy="50%"
                  r="50%"
                  data-slot="scroll-progress-rest"
                  className="stroke-muted forced-colors:stroke-[GrayText]"
                />
                <circle
                  cx="50%"
                  cy="50%"
                  r="50%"
                  pathLength="1"
                  strokeDasharray="1 1"
                  stroke={tone === "glow" ? `url(#${lights})` : undefined}
                  data-slot={fill}
                  className={cn(fills.ring, tone === "primary" && "stroke-primary")}
                />
              </svg>
            ) : (
              (variant === "steps" ? ids : [""]).map((id) => (
                // Turned round as a whole from right to left, the lights with it.
                <span
                  key={id}
                  data-slot="scroll-progress-bar"
                  className={cn(
                    "relative min-w-0 flex-1 overflow-x-clip rtl:-scale-x-100",
                    variant === "steps" && "rounded-full bg-muted forced-colors:bg-[GrayText]",
                  )}
                >
                  <span data-slot={fill} className={cn(fills.bar, tones[tone])} />
                </span>
              ))
            )}
          </div>
          {children}
        </>
      ),
    },
    ref,
  );
});
