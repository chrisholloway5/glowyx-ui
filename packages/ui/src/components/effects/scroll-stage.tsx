"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useRender } from "../../hooks/use-render.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { within } from "../../lib/effect-numbers.js";
import { findScroller, pageOf, placeInView } from "../../lib/scroll-range.js";

const root = "[data-glowyx-scroll-stage]";
const frame = "[data-scroll-stage-frame]";
const light = "[data-scroll-stage-light]";
const own = (name: string) => `--glowyx-scroll-stage-${name}`;
const radius = "var(--glowyx-scroll-stage-radius,calc(var(--radius,1rem)*1.5))";
/** The part of the way that somebody sees before the script knows better. */
const range = `animation-timeline:${own("way")};animation-range:cover 0% cover var(${own("to")},50%)`;

const styles = [
  // Layout containment: what is moved, or as wide as the window, never makes the page longer or wider.
  `${root}{contain:layout}`,
  `${root}[data-from=tilted]{perspective:75rem}`,
  // Turned on its lower edge, it is never larger than the room it has.
  `${frame}{position:relative;transform-origin:50% 100%}`,
  `${root}[data-from=small]:not([data-bleed]) ${frame}{clip-path:inset(0% 0% round ${radius})}`,
  // The window's width with its scrollbar, until the script has measured it without.
  `${root}[data-bleed] ${frame}{width:var(${own("width")},100vw);margin-inline-start:var(${own("start")},calc(50% - 50vw))}`,
  // Somebody with a keyboard must see where they are, also at an edge that is still cut off.
  `${frame}:has(:focus-visible){clip-path:none!important}`,
  `${light}{position:absolute;inset:0;z-index:-1;opacity:0;pointer-events:none;border-radius:${radius};`,
  "box-shadow:0 2.5rem 5rem -1.5rem rgb(0 0 0/calc(.45*(1 - var(--glow-dark,0))))}",
  `[data-scroll-stage-glow]{position:absolute;inset:-7rem -4% auto;height:14rem;`,
  "background:radial-gradient(closest-side,color-mix(in oklab,var(--glow-1,oklch(0.58 0.22 265)) calc(var(--glow-dark,0)*60%),transparent),transparent)}",
  "@media (forced-colors:active),print{",
  `${light}{display:none}}`,
  // Before the script runs the server's page has to show what the script will show.
  "@media screen and (scripting:enabled) and (prefers-reduced-motion:no-preference){",
  `${root}[data-start=load]:not([data-live]) ${frame}{transform:var(${own("turn")});clip-path:var(${own("clip")})}`,
  `${root}[data-start=load]:not([data-live]) ${light}{opacity:1}`,
  "@supports (animation-timeline:view()){",
  `${root}{view-timeline:${own("way")} block}`,
  `${root}[data-start=enter]:not([data-live]) ${frame}{animation:glowyx-scroll-stage-rise auto linear both;${range}}`,
  `${root}[data-start=enter]:not([data-live]) ${light}{animation:glowyx-scroll-stage-fade auto linear both;${range}}`,
  "}}",
  `@keyframes glowyx-scroll-stage-rise{from{transform:var(${own("turn")});clip-path:var(${own("clip")})}}`,
  "@keyframes glowyx-scroll-stage-fade{from{opacity:1}to{opacity:0}}",
].join("");

/** The furthest it leans back, in degrees. Beyond it words on a screen can't be read. */
const LEAN = 24;
/** The furthest it lies below its place, in px. */
const DROP = 200;

export interface ScrollStageOwnProps {
  /**
   * How it begins. `"tilted"` leans back like a lid and straightens. `"small"` is narrow with round
   * corners and grows. `"low"` rises from below, with a shadow that fades. Default `"tilted"`.
   */
  from?: "tilted" | "small" | "low" | undefined;
  /** How far it is from its end when it begins, from 0 to 1. Default `0.5`. */
  amount?: number | undefined;
  /**
   * Where the movement begins: when it comes into the window from below, or with the page at its top,
   * for what can be seen already when the page opens. Default `"enter"`.
   */
  start?: "enter" | "load" | undefined;
  /**
   * Where it is finished: with its middle in the middle of the window, or with its upper edge at the
   * window's. What is higher than the window is always finished at its upper edge. Default `"center"`.
   */
  end?: "center" | "top" | undefined;
  /** Lets `"small"` grow to the edges of the window, or of the box that scrolls. Default `false`. */
  bleed?: boolean | undefined;
}

export type ScrollStageProps = Omit<
  UseRenderComponentProps<"div">,
  "ref" | keyof ScrollStageOwnProps
> &
  ScrollStageOwnProps;

const px = (value: number) => `${Math.round(value * 10) / 10}px`;

/** The first keyframe. The last one is the thing itself. */
function beginOf(from: "tilted" | "small" | "low", amount: number): Keyframe {
  if (from === "tilted") return { transform: `rotateX(${Math.round(amount * LEAN * 10) / 10}deg)` };
  if (from === "low") return { transform: `translateY(${px(amount * DROP)})` };
  const [y, x] = [amount * 20, amount * 34].map((part) => `${Math.round(part * 10) / 10}%`);
  return { clipPath: `inset(${y} ${x} round ${radius})` };
}

/**
 * Lets a screen, a picture or a film straighten, grow or rise into its place while people scroll. It
 * is laid out in that place from the start, so nothing around it moves and the page keeps its height.
 */
export const ScrollStage = forwardRef<HTMLElement, ScrollStageProps>(function ScrollStage(
  {
    from = "tilted",
    amount = 0.5,
    start = "enter",
    end = "center",
    bleed = false,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const stage = useRef<HTMLElement>(null);
  const moving = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLSpanElement>(null);
  /** The stretch of its way through the window in which it moves, as shares of the whole. */
  const [way, setWay] = useState({ from: 0, to: 0.5 });
  const wide = bleed && from === "small";

  const measure = useStableCallback(() => {
    const element = stage.current;
    if (!element) return;
    const scroller = findScroller(element, "y");
    const place = placeInView(element, scroller, "y");
    if (!place) return;
    const { box, view, offset } = place;
    const page = scroller ?? pageOf(element);
    const whole = view.size + box.size;
    if (whole <= 0) return;
    const gone = view.start + view.size - box.start;
    const top = view.size / whole;
    const left = Math.max(0, page.scrollHeight - page.clientHeight - offset);
    const share = (px: number) => Math.min(1, Math.max(0, Math.round((px / whole) * 1e4) / 1e4));
    // At the end of a page it can't come as far as the middle, and must not stay half turned.
    const to = Math.min(
      share(whole * (end === "top" ? top : Math.min(0.5, top))),
      share(gone + left),
    );
    const next = { from: start === "load" ? Math.min(to, share(gone - offset)) : 0, to };
    setWay((last) => (last.from === next.from && last.to === next.to ? last : next));

    if (!wide) return;
    const [edge, own] = [page.getBoundingClientRect(), element.getBoundingClientRect()];
    const leftOf = scroller ? edge.left + page.clientLeft : 0;
    const gap =
      getComputedStyle(element).direction === "rtl"
        ? leftOf + page.clientWidth - own.right
        : own.left - leftOf;
    element.style.setProperty("--glowyx-scroll-stage-width", `${page.clientWidth}px`);
    element.style.setProperty("--glowyx-scroll-stage-start", px(-gap));
  });
  // Before the paint. What it depends on is what changes the answer.
  useIsomorphicLayoutEffect(measure, [measure, start, end, wide]);
  const watch = useCallback(
    (element: HTMLElement) => {
      if (typeof ResizeObserver === "undefined") return undefined;
      const sizes = new ResizeObserver(measure);
      for (const box of [element, findScroller(element, "y"), element.ownerDocument.body]) {
        if (box) sizes.observe(box);
      }
      return () => sizes.disconnect();
    },
    [measure],
  );
  useAttach(stage, watch);

  const begin = beginOf(from, within(amount, 0, 1, 0.5));
  const last: Keyframe[] =
    from === "small"
      ? wide
        ? [{ clipPath: "inset(0% 0% round 0px)" }]
        : [{ clipPath: `inset(0% 0% round ${radius})` }]
      : [{ transform: "none" }];
  const hydrated = useHydrated();
  /**
   * A browser that can't play by scrolling shows the server's page in its last place. What people see
   * there stays so until its way is over: to begin under their eyes would be a jump.
   */
  const [held, setHeld] = useState(
    () => !hydrated && start === "enter" && !("ViewTimeline" in globalThis),
  );
  useScrollProgress(stage, (progress) => setHeld(progress > 0 && progress < 1), {
    ...way,
    disabled: !held,
  });
  const options = { subject: stage, ...way, disabled: held };
  useScrollAnimation(moving, [begin, ...last], options);
  useScrollAnimation(shade, [{ opacity: 1 }, { opacity: 0 }], options);
  // After the two above: from here on they show what the styles have shown so far.
  useEffect(() => stage.current?.setAttribute("data-live", ""));

  const ownProps: Record<string, unknown> = {
    "data-glowyx-scroll-stage": "",
    "data-from": from,
    "data-start": start,
    "data-bleed": wide ? "" : undefined,
    className: cn("glowyx relative block", className),
    style: {
      "--glowyx-scroll-stage-turn": begin.transform,
      "--glowyx-scroll-stage-clip": begin.clipPath,
      "--glowyx-scroll-stage-to": `${way.to * 100}%`,
      ...style,
    } as CSSProperties,
    children: (
      <>
        <div ref={moving} data-scroll-stage-frame="">
          {from !== "small" && (
            <span ref={shade} data-scroll-stage-light="" aria-hidden="true">
              <span data-scroll-stage-glow="" />
            </span>
          )}
          {children}
        </div>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-scroll-stage", precedence: "default" }}>{styles}</style>
      </>
    ),
  };
  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, stage],
    props: mergeProps<"div">(props, ownProps),
  });
});
