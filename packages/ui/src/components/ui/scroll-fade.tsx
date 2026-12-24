"use client";

import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useScrollState } from "../../hooks/use-scroll-state.js";
import { type Space, spaceSteps } from "../../lib/layout-props.js";
import { observeSize } from "../../lib/observe-size.js";
import { isFocusable } from "../../lib/tabbable.js";

export interface ScrollFadeOwnProps {
  /** The way it scrolls. Default `"y"`. */
  axis?: "x" | "y" | "both" | undefined;
  /** How deep the fade is: a number counts quarter rems, a string is any CSS length. Default `8`, 2rem. */
  size?: Space | undefined;
  /**
   * Which edges fade: `"auto"` those with more behind them, `"start"` and `"end"` only that one, when
   * there is more, `"always"` both, also when everything fits. Default `"auto"`.
   */
  edges?: "auto" | "always" | "start" | "end" | undefined;
  /**
   * `"mask"` lets the content melt into whatever is behind it, `"shadow"` lays a soft shade over the
   * edge, `"line"` draws a hairline there. Default `"mask"`.
   */
  variant?: "mask" | "shadow" | "line" | undefined;
}
export type ScrollFadeProps = ScrollFadeOwnProps & PartProps<"div">;

/**
 * How it works. The script writes what is left to scroll on each side into `--glowyx-scroll-fade-top`
 * and so on. Each side fades as deep as `size`, or as what is left when that is less, so the last line
 * is never dimmed at the end. It also writes what no stylesheet knows: how wide the browser's scrollbars
 * are, which must not fade, and where the frame lies that carries a shade or a line.
 */
const depths = [
  "[--glowyx-scroll-fade-t:min(var(--glowyx-scroll-fade-depth),var(--glowyx-scroll-fade-top,0px))]",
  "[--glowyx-scroll-fade-r:min(var(--glowyx-scroll-fade-depth),var(--glowyx-scroll-fade-right,0px))]",
  "[--glowyx-scroll-fade-b:min(var(--glowyx-scroll-fade-depth),var(--glowyx-scroll-fade-bottom,0px))]",
  "[--glowyx-scroll-fade-l:min(var(--glowyx-scroll-fade-depth),var(--glowyx-scroll-fade-left,0px))]",
];

/**
 * Four strips that never fade, for the border and the scrollbars, and then the two fades, of which only
 * what both leave is seen. Not while the box itself has the focus: a mask cuts its ring off. Nor where
 * people ask for more contrast: a line takes its place there.
 */
const maskClasses = [
  "data-overflowing:[mask-image:linear-gradient(#000,#000),linear-gradient(#000,#000),linear-gradient(#000,#000),linear-gradient(#000,#000),linear-gradient(to_bottom,transparent,#000_var(--glowyx-scroll-fade-t),#000_calc(100%-var(--glowyx-scroll-fade-b)),transparent),linear-gradient(to_right,transparent,#000_var(--glowyx-scroll-fade-l),#000_calc(100%-var(--glowyx-scroll-fade-r)),transparent)]",
  "[mask-size:100%_var(--glowyx-scroll-fade-rim-t,0px),100%_var(--glowyx-scroll-fade-rim-b,0px),var(--glowyx-scroll-fade-rim-l,0px)_100%,var(--glowyx-scroll-fade-rim-r,0px)_100%,var(--glowyx-scroll-fade-w,100%)_var(--glowyx-scroll-fade-h,100%),var(--glowyx-scroll-fade-w,100%)_var(--glowyx-scroll-fade-h,100%)]",
  "[mask-position:left_top,left_bottom,left_top,right_top,left_var(--glowyx-scroll-fade-rim-l,0px)_top_var(--glowyx-scroll-fade-rim-t,0px),left_var(--glowyx-scroll-fade-rim-l,0px)_top_var(--glowyx-scroll-fade-rim-t,0px)]",
  "mask-no-repeat [mask-composite:add,add,add,add,intersect,add] [mask-origin:border-box]",
  "data-overflowing:focus-visible:mask-none contrast-more:data-overflowing:mask-none forced-colors:data-overflowing:mask-none",
];

/**
 * A pane over what is seen of the content. It sticks to the corner, and its margins take back the room
 * it needs and the padding and gap around it, so nothing moves.
 */
const paneClasses = [
  "before:pointer-events-none before:sticky before:start-(--glowyx-scroll-fade-x) before:top-(--glowyx-scroll-fade-y) before:z-1 before:col-span-full before:hidden before:flex-none before:self-start",
  "before:h-(--glowyx-scroll-fade-h) before:w-(--glowyx-scroll-fade-w) before:[margin:var(--glowyx-scroll-fade-margin)]",
  "before:bg-no-repeat before:[background-position:top,bottom,left,right]",
  "before:[background-image:linear-gradient(to_bottom,var(--glowyx-scroll-fade-from),var(--glowyx-scroll-fade-to)),linear-gradient(to_top,var(--glowyx-scroll-fade-from),var(--glowyx-scroll-fade-to)),linear-gradient(to_right,var(--glowyx-scroll-fade-from),var(--glowyx-scroll-fade-to)),linear-gradient(to_left,var(--glowyx-scroll-fade-from),var(--glowyx-scroll-fade-to))]",
  "before:[background-size:100%_var(--glowyx-scroll-fade-t),100%_var(--glowyx-scroll-fade-b),var(--glowyx-scroll-fade-l)_100%,var(--glowyx-scroll-fade-r)_100%]",
];

/** The line that every variant becomes in forced colours and with more contrast. */
const plainLine =
  "contrast-more:[--glowyx-scroll-fade-depth:1px] forced-colors:[--glowyx-scroll-fade-depth:1px] contrast-more:[--glowyx-scroll-fade-from:--theme(--color-foreground)] contrast-more:[--glowyx-scroll-fade-to:--theme(--color-foreground)] forced-colors:[--glowyx-scroll-fade-from:CanvasText] forced-colors:[--glowyx-scroll-fade-to:CanvasText]";

const deep = "[--glowyx-scroll-fade-depth:var(--glowyx-scroll-fade-size)]";

const variants = {
  mask: [
    deep,
    maskClasses,
    paneClasses,
    "contrast-more:data-overflowing:before:block forced-colors:data-overflowing:before:block",
  ],
  shadow: [
    deep,
    paneClasses,
    "data-overflowing:before:block",
    // Black in both modes, and more of it on a dark ground, where a little can't be seen.
    "[--glowyx-scroll-fade-from:oklch(0_0_0/calc(0.1+0.26*var(--glow-dark,0)))] [--glowyx-scroll-fade-to:transparent]",
  ],
  line: [
    "[--glowyx-scroll-fade-depth:1px]",
    paneClasses,
    "data-overflowing:before:block",
    "[--glowyx-scroll-fade-from:--theme(--color-border)] [--glowyx-scroll-fade-to:--theme(--color-border)]",
  ],
};

const axes = {
  x: "min-w-0 overflow-x-auto overflow-y-hidden",
  y: "min-h-0 overflow-y-auto",
  both: "min-h-0 min-w-0 overflow-auto",
};

/** What has the focus never stands under a fade: the browser scrolls it clear of this. */
const clearance = {
  x: "scroll-px-(--glowyx-scroll-fade-size)",
  y: "scroll-py-(--glowyx-scroll-fade-size)",
  both: "scroll-p-(--glowyx-scroll-fade-size)",
};

/** Deeper than any fade, in px. From there on nothing is written while it scrolls. */
const FAR = 240;

const sides = ["top", "right", "bottom", "left"] as const;

/** How far it can still scroll towards each side, whichever end the browser counts from. */
function roomLeft(element: HTMLElement, style: CSSStyleDeclaration): Record<string, number> {
  const wide = element.scrollWidth - element.clientWidth;
  const high = element.scrollHeight - element.clientHeight;
  const flex = style.display.endsWith("flex") ? style.flexDirection : "";
  const fromRight = (style.direction === "rtl") !== (flex === "row-reverse");
  const left = element.scrollLeft + (fromRight ? wide : 0);
  const top = element.scrollTop + (flex === "column-reverse" ? high : 0);
  return { top, right: wide - left, bottom: high - top, left };
}

/** What isn't in the way of the content: borders and scrollbars, and the pane's margins. */
function frameOf(element: HTMLElement, style: CSSStyleDeclaration): Record<string, string> {
  const px = (name: string) => Number.parseFloat(style.getPropertyValue(name)) || 0;
  const { clientWidth: width, clientHeight: height, clientTop: top, clientLeft: left } = element;
  const rtl = style.direction === "rtl";
  const isFlex = style.display.endsWith("flex");
  const inRow = isFlex && !style.flexDirection.startsWith("column");
  const inColumn = !inRow && (isFlex || style.display.endsWith("grid"));
  const paddingX = px(rtl ? "padding-right" : "padding-left");
  const paddingY = px("padding-top");
  const before = -paddingX;
  const after = paddingX - width - (inRow ? px("column-gap") : 0);
  const below = paddingY - height - (inColumn ? px("row-gap") : 0);
  return {
    w: `${width}px`,
    h: `${height}px`,
    "rim-t": `${top}px`,
    "rim-l": `${left}px`,
    "rim-r": `${element.offsetWidth - width - left}px`,
    "rim-b": `${element.offsetHeight - height - top}px`,
    // What is sticky stops at the padding, and this has to reach the edge.
    x: `${before}px`,
    y: `${-paddingY}px`,
    margin: `${-paddingY}px ${rtl ? before : after}px ${below}px ${rtl ? after : before}px`,
  };
}

const canFocus =
  "a[href],button,input,select,textarea,summary,audio,video,iframe,[contenteditable],[tabindex]";

/**
 * A box that scrolls and fades its edge where there is more to see. It draws one element with the
 * browser's own scrollbar; give it a height or a width. With `render` it is your own list.
 *
 * With nothing in it that takes the focus it becomes a Tab stop, so that the arrow keys can scroll it.
 * Name it then with `aria-label` or `aria-labelledby`.
 */
export const ScrollFade = forwardRef<HTMLElement, ScrollFadeProps>(function ScrollFade(
  { axis = "y", size = 8, edges = "auto", variant = "mask", ...props },
  forwardedRef,
) {
  const element = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(element, forwardedRef);
  const x = useScrollState({ target: element, axis: "x" });
  const y = useScrollState({ target: element, axis: "y" });
  const overflows = (axis !== "y" && x.overflowing) || (axis !== "x" && y.overflowing);

  /** What stands in the element's style. Another element, as a new `render` brings, has nothing there. */
  const written = useRef<{ on: HTMLElement; values: Map<string, string> } | undefined>(undefined);
  const write = useCallback((values: Record<string, string>) => {
    const on = element.current;
    if (!on) return;
    if (written.current?.on !== on) written.current = { on, values: new Map() };
    const known = written.current.values;
    for (const [name, value] of Object.entries(values)) {
      if (known.get(name) === value) continue;
      known.set(name, value);
      on.style.setProperty(`--glowyx-scroll-fade-${name}`, value);
    }
  }, []);

  const follow = useCallback(() => {
    if (!element.current) return;
    const style = getComputedStyle(element.current);
    const left = roomLeft(element.current, style);
    const starts = ["top", style.direction === "rtl" ? "right" : "left"];
    const result: Record<string, string> = {};
    for (const side of sides) {
      const across = side === "left" || side === "right";
      const isStart = starts.includes(side);
      const isOff =
        axis === (across ? "y" : "x") ||
        (edges === "start" && !isStart) ||
        (edges === "end" && isStart);
      const room = edges === "always" ? FAR : Math.min(FAR, Math.max(0, left[side] ?? 0));
      result[side] = `${isOff ? 0 : Math.round(room)}px`;
    }
    write(result);
  }, [axis, edges, write]);
  const measure = useCallback(() => {
    if (!element.current) return;
    write(frameOf(element.current, getComputedStyle(element.current)));
    follow();
  }, [follow, write]);

  // After every render, since that is when the content changes.
  useIsomorphicLayoutEffect(measure);
  const observe = useCallback(
    // The inside: it changes with the padding, and when a scrollbar comes.
    (on: HTMLElement) => observeSize(on, measure, { box: "content-box" }),
    [measure],
  );
  useAttach(element, observe);
  const { subscribe: subscribeX } = x;
  const { subscribe: subscribeY } = y;
  useEffect(() => {
    const ends = [subscribeX(follow), subscribeY(follow)];
    return () => {
      for (const end of ends) end();
    };
  }, [subscribeX, subscribeY, follow]);

  const [isStop, setIsStop] = useState(false);
  // eslint-disable-next-line -- what it depends on is chosen on purpose
  useEffect(() => {
    const inside = overflows
      ? (element.current?.querySelectorAll<HTMLElement>(canFocus) ?? [])
      : [];
    setIsStop(overflows && ![...inside].some((each) => each.tabIndex >= 0 && isFocusable(each)));
  });

  const { "aria-label": label, "aria-labelledby": labelledBy, render } = props;
  return usePart(
    "div",
    "scroll-fade",
    cn(
      // relative holds hidden text, or it would escape the box that scrolls.
      "relative focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      axes[axis],
      variant !== "line" && clearance[axis],
      depths,
      variants[variant],
      plainLine,
    ),
    props,
    ref,
    {
      "data-variant": variant,
      "data-axis": axis,
      "data-edges": edges,
      "data-overflowing": overflows || edges === "always" ? "" : undefined,
      // On an element of the caller's own, a role would take that element's away.
      role: !render && (label || labelledBy) ? "region" : undefined,
      tabIndex: isStop ? 0 : undefined,
      style: {
        "--glowyx-scroll-fade-size": spaceSteps(size).base ?? "2rem",
      } as CSSProperties,
    },
  );
});
