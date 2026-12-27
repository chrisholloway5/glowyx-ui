"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type AnimationEvent, type CSSProperties, forwardRef, useRef } from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { nearControl } from "../../lib/near-control.js";

const root = "[data-glowyx-text-highlight]";
const seen = `${root}[data-trigger=view]`;
const hovered = `${root}[data-trigger=hover]`;

// So long for each line, as a pen needs, but a long phrase doesn't keep the reader waiting.
const time =
  "min(var(--glowyx-text-highlight-duration) * var(--glowyx-text-highlight-lines,1),max(1.5s,var(--glowyx-text-highlight-duration)))";

// The band is the background of the inline box. A browser paints that as one long strip which it cuts
// into the lines, so a size that grows runs along line after line, and stays right when they change.
const styles = [
  "@keyframes glowyx-text-highlight-run{from{background-size:0% var(--glowyx-text-highlight-height)}}",
  "@keyframes glowyx-text-highlight-fade{from{background-color:transparent;box-shadow:0 0 0 0 transparent}}",
  "@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){",
  `${seen}{animation:glowyx-text-highlight-run ${time} cubic-bezier(.45,0,.4,1) var(--glowyx-text-highlight-delay) backwards}`,
  `${seen}[data-variant=fade]{animation-name:glowyx-text-highlight-fade}`,
  `${seen}[data-reveal=armed]{animation:none;--glowyx-text-highlight-on:0}`,
  `${seen}[data-reveal=done]{animation:none}}`,
].join("");

// Apart, because only a few highlights wait for a pointer.
const hoverStyles = [
  `${hovered}{--glowyx-text-highlight-on:0}`,
  `@media (prefers-reduced-motion: no-preference){${hovered}{transition:background-size ${time} ease-out,background-color .3s,box-shadow .3s,color .15s}}`,
  nearControl(
    hovered,
    "--glowyx-text-highlight-on:1;--glowyx-text-highlight-text:var(--foreground,currentColor)",
  ),
  `@media (forced-colors: active){${hovered}{background:none;color:inherit}${nearControl(hovered, "background:Mark;color:MarkText")}}`,
].join("");

/**
 * Each tone and its strength in percent, by day and then what night adds. With these the text colour
 * keeps 5:1 on every one of them over `background`, `card` and `muted`, and the front edge 4.5:1.
 */
const tones = {
  cobalt: [cobalt, 20, 20],
  sun: [sun, 60, -23],
  coral: [coral, 34, 6],
  success: ["var(--success, oklch(0.53 0.13 155))", 22, 14],
  neutral: ["var(--foreground, oklch(0.18 0.02 265))", 12, 8],
} as const;

// They stick out by less than half a space, or two that follow each other would add up between them. In
// Firefox the margin at the end is a percentage while a box looks for its width, which is nothing then:
// it takes that room off the line before the margin gives it back, so in a box that is as wide as its
// words the last one went onto a second line.
const looks = {
  marker:
    "[--glowyx-text-highlight-height:66%] -ms-[0.1em] me-(--glowyx-text-highlight-end) [--glowyx-text-highlight-end:-0.1em] supports-[-moz-appearance:none]:[--glowyx-text-highlight-end:max(-0.1em,-100%)] rounded-(--glowyx-text-highlight-radius,0.18em) px-[0.1em] text-foreground",
  underline:
    "[--glowyx-text-highlight-height:var(--glowyx-text-highlight-line,0.18em)] text-inherit",
  // No higher than the line: in a tight heading the bands of two lines would add up too.
  block:
    "[--glowyx-text-highlight-height:min(100%,1lh)] [--glowyx-text-highlight-y:50%] -ms-[0.12em] me-(--glowyx-text-highlight-end) [--glowyx-text-highlight-end:-0.12em] supports-[-moz-appearance:none]:[--glowyx-text-highlight-end:max(-0.12em,-100%)] rounded-(--glowyx-text-highlight-radius,0.2em) px-[0.12em] py-[0.06em] text-foreground",
  fade: "-ms-[0.1em] me-(--glowyx-text-highlight-end) [--glowyx-text-highlight-end:-0.1em] supports-[-moz-appearance:none]:[--glowyx-text-highlight-end:max(-0.1em,-100%)] rounded-(--glowyx-text-highlight-radius,0.3em) px-[0.1em] text-foreground",
};

const sweep =
  "bg-[linear-gradient(var(--glowyx-text-highlight-angle),var(--glowyx-text-highlight-band)_calc(100%_-_0.9em),var(--glowyx-text-highlight-edge)_calc(100%_-_0.15em),transparent)] bg-no-repeat";

// The strip ends 1em beyond the words, so that its bright front edge has run out of sight there.
const strip =
  "bg-[length:calc((100%_+_1em)_*_var(--glowyx-text-highlight-on,1))_var(--glowyx-text-highlight-height)] bg-[position:var(--glowyx-text-highlight-from)_var(--glowyx-text-highlight-y,100%)]";

const directions = {
  start:
    "[--glowyx-text-highlight-angle:90deg] [--glowyx-text-highlight-from:0%] rtl:[--glowyx-text-highlight-angle:270deg] rtl:[--glowyx-text-highlight-from:100%]",
  end: "[--glowyx-text-highlight-angle:270deg] [--glowyx-text-highlight-from:100%] rtl:[--glowyx-text-highlight-angle:90deg] rtl:[--glowyx-text-highlight-from:0%]",
};

export interface TextHighlightOwnProps {
  /**
   * A band over the lower two thirds of the line, a thick line under the words, a band as high as the
   * letters, or a soft glow that comes up all at once, for lines with some room between them. Default
   * `"marker"`.
   */
  variant?: "marker" | "underline" | "block" | "fade" | undefined;
  /** The colour. Default `"sun"`, a pale yellow. */
  tone?: "cobalt" | "sun" | "coral" | "success" | "neutral" | undefined;
  /** Any other colour, at full strength: it is thinned as the tones are, by day and by night. */
  color?: string | undefined;
  /**
   * When it comes: once the words are seen, while the link or button around them, or they themselves,
   * are hovered or focused, or never, because it is simply there. Default `"view"`.
   */
  trigger?: "view" | "hover" | "none" | undefined;
  /** The side it grows from, in reading direction. Default `"start"`. */
  direction?: "start" | "end" | undefined;
  /** Seconds for each line the words stand on, and 1.5 for all of them at the most. Default `0.6`. */
  duration?: number | undefined;
  /** Seconds to wait before it starts. Default `0`. */
  delay?: number | undefined;
  /** Run again each time the words come back into view. Default `false`: once. */
  replay?: boolean | undefined;
  /** Its turn among several that are seen together, from 0: it waits for one `duration` each. Default `0`. */
  order?: number | undefined;
}

export type TextHighlightProps = Omit<UseRenderComponentProps<"mark">, "ref" | "color"> &
  TextHighlightOwnProps;

/** Words that a felt pen marks once the reader gets to them, line after line. */
export const TextHighlight = forwardRef<HTMLElement, TextHighlightProps>(function TextHighlight(
  {
    variant = "marker",
    tone = "sun",
    color,
    trigger = "view",
    direction = "start",
    duration = 0.6,
    delay = 0,
    replay,
    order = 0,
    onAnimationEnd,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const nothing = useRef<HTMLElement>(null);
  const [state, settle] = useReveal(trigger === "view" ? ref : nothing, { replay });

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element || state === "done") return;
    // A server's page started without us. With another length the band would jump back.
    const [running] = element.getAnimations?.() ?? [];
    if (state === "auto" && Number(running?.currentTime) > 50) return;
    element.style.setProperty(
      "--glowyx-text-highlight-lines",
      String(element.getClientRects().length || 1),
    );
  }, [state]);

  const [light, day, night] = color ? ([color, 35, 5] as const) : tones[tone];
  const ink = "var(--foreground, oklch(0.18 0.02 265))";
  // A thin line of yellow would be lost on white, so by day it takes some of the text's colour. One in
  // the text's own colour would look like a link's.
  const line =
    !color && tone === "neutral"
      ? `color-mix(in oklab, ${ink} 50%, transparent)`
      : `color-mix(in oklab, ${light} ${!color && tone === "sun" ? "calc(80% + 20% * var(--glow-dark, 0))" : "100%"}, ${ink})`;
  /** `more` percent on top of the tone's own strength. */
  const band = (more: string) =>
    variant === "underline"
      ? line
      : `color-mix(in oklab, ${light} calc((${day}% + ${night}% * var(--glow-dark, 0)${more}) * var(--glowyx-text-highlight-on, 1)), transparent)`;
  const fades = variant === "fade";

  const own: Record<string, unknown> = {
    "data-glowyx-text-highlight": "",
    "data-variant": variant,
    "data-tone": tone,
    "data-trigger": trigger,
    "data-reveal": trigger === "view" && state !== "auto" ? state : undefined,
    className: cn(
      "glowyx [print-color-adjust:exact] forced-colors:bg-[Mark] forced-colors:bg-none forced-colors:text-[MarkText] forced-colors:shadow-none",
      looks[variant],
      fades
        ? "bg-(--glowyx-text-highlight-band) shadow-[0_0_0.3em_var(--glowyx-text-highlight-band)]"
        : ["bg-transparent", sweep, strip, directions[direction]],
      // Until then the words are what the link around them makes them.
      trigger === "hover" &&
        variant !== "underline" &&
        "text-(color:--glowyx-text-highlight-text,inherit)",
      className,
    ),
    style: {
      // Its glow reaches the words next to it, and by night that would be too bright.
      "--glowyx-text-highlight-band": band(fades ? " - 6% * var(--glow-dark, 0)" : ""),
      ...(!fades && {
        "--glowyx-text-highlight-edge": band(" + 15% - 9% * var(--glow-dark, 0)"),
      }),
      "--glowyx-text-highlight-duration": seconds(duration),
      "--glowyx-text-highlight-delay": seconds(delay + within(order, 0, 100, 0) * duration),
      ...style,
    } as CSSProperties,
    onAnimationEnd: (event: AnimationEvent<HTMLElement>) => {
      onAnimationEnd?.(event);
      if (event.target === event.currentTarget) settle();
    },
    children: (
      <>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-text-highlight", precedence: "default" }}>{styles}</style>
        {trigger === "hover" && (
          <style {...{ href: "glowyx-text-highlight-hover", precedence: "default" }}>
            {hoverStyles}
          </style>
        )}
      </>
    ),
  };

  const mark = useRender({
    defaultTagName: "mark",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"mark">(props, own),
  });
  // An empty pair of paddings would be a blot.
  const empty =
    children === undefined || children === null || children === false || children === "";
  return empty && !render ? null : mark;
});
