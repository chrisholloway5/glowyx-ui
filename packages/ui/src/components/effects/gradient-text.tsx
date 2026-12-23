"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { useInView } from "../../hooks/use-in-view.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";

// Each glow is deepened toward the text colour so the words keep 4.5:1 in light and dark mode.
// The value after each comma is for a page that doesn't define that variable.
const ink = "var(--foreground, oklch(0.18 0.02 265))";
const defaultColors = [
  `color-mix(in oklab, var(--glow-1, oklch(0.58 0.22 265)) 70%, ${ink})`,
  `color-mix(in oklab, var(--glow-2, oklch(0.7 0.19 30)) 70%, ${ink})`,
];

const keyframes = [
  "@keyframes glowyx-gradient-pan{from{background-position:0% 50%}to{background-position:200% 50%}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-gradient]{animation:glowyx-gradient-pan var(--glowyx-gradient-duration) linear infinite}}",
  "[data-glowyx-gradient][data-paused]{animation-play-state:paused}",
].join("");

export interface GradientTextOwnProps {
  /** Colours of the gradient, in order. It loops back to the first. Default: the theme's cobalt and coral glows. */
  colors?: string[] | undefined;
  /**
   * Seconds for one pass of the gradient: a bigger number is slower. Default `6`. Another number
   * while it moves puts the gradient in another place. To stop it, use `paused`.
   */
  duration?: number | undefined;
  /** Holds the gradient where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}

export type GradientTextProps = Omit<useRender.ComponentProps<"span">, "ref"> &
  GradientTextOwnProps;

/** Paints its text with a slowly moving gradient. The words stay ordinary, selectable text. */
export const GradientText = forwardRef<HTMLElement, GradientTextProps>(function GradientText(
  { colors, duration = 6, paused = false, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const pageVisible = usePageVisible();

  const stops = colors && colors.length > 0 ? colors : defaultColors;
  const own: Record<string, unknown> = {
    "data-glowyx-gradient": "",
    "data-paused": !paused && inView && pageVisible ? undefined : "",
    // glowyx isn't a utility: it marks the element as ours. A data-slot would too, but styles.css
    // takes the size and weight off a heading that has one.
    className: cn(
      "glowyx bg-[length:200%_auto] bg-[linear-gradient(90deg,var(--glowyx-gradient-colors))] bg-clip-text text-transparent",
      // Room for a slanted letter that leans out: the gradient is only painted inside the box. Any
      // more, and a 72px heading would make a page with 16px at its sides scroll sideways.
      "-mx-[0.22em] px-[0.22em]",
      // Browsers leave backgrounds out of a printed page, and here the background is the words.
      // Paper is white in dark mode too, so there the glows are deepened with black.
      "[print-color-adjust:exact] print:[--foreground:black]",
      "motion-reduce:animate-none",
      className,
    ),
    style: {
      "--glowyx-gradient-colors": [...stops, stops[0]].join(", "),
      "--glowyx-gradient-duration": `${duration}s`,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-gradient-text", precedence: "default" }}>{keyframes}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(own, props),
  });
});
