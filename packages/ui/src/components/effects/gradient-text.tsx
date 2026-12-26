"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { useInView } from "../../hooks/use-in-view.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { useRender } from "../../hooks/use-render.js";

// Each glow is deepened toward the text colour so the words keep 4.5:1 in light and dark mode.
// The value after each comma is for a page that doesn't define that variable.
const ink = "var(--foreground, oklch(0.18 0.02 265))";
const defaultColors = [
  `color-mix(in oklab, var(--glow-1, oklch(0.58 0.22 265)) 70%, ${ink})`,
  `color-mix(in oklab, var(--glow-2, oklch(0.7 0.19 30)) 70%, ${ink})`,
];

const keyframes = [
  "@keyframes glowyx-gradient-text-pan{from{background-position:0% 50%}to{background-position:200% 50%}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-gradient-text]{animation:glowyx-gradient-text-pan var(--glowyx-gradient-text-duration,6s) linear infinite}}",
  "[data-glowyx-gradient-text][data-paused]{animation-play-state:paused}",
  // Firefox takes the room at the end off the line before the margin gives it back, so in a box that is
  // as wide as its words the last one went onto a second line. A percentage is nothing while a box looks
  // for its width: there the box takes the room in, and everywhere else this is -0.22em too.
  "@supports (-moz-appearance:none){[data-glowyx-gradient-text]{--glowyx-gradient-text-end:max(-0.22em,-100%)}}",
].join("");

export interface GradientTextOwnProps {
  /** Colours of the gradient, in order. It loops back to the first. Default: the theme's cobalt and coral glows. */
  colors?: readonly string[] | undefined;
  /**
   * Seconds for one pass of the gradient: a bigger number is slower. Default `6`. Another number
   * while it moves puts the gradient in another place. To stop it, use `paused`.
   */
  duration?: number | undefined;
  /** Holds the gradient where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}

export type GradientTextProps = Omit<UseRenderComponentProps<"span">, "ref"> & GradientTextOwnProps;

/** Paints its text with a slowly moving gradient. The words stay ordinary, selectable text. */
export const GradientText = forwardRef<HTMLElement, GradientTextProps>(function GradientText(
  { colors, duration, paused = false, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const pageVisible = usePageVisible();
  const scope = useMotionScope();

  const stops = colors?.length ? colors : defaultColors;
  const own: Record<string, unknown> = {
    "data-glowyx-gradient-text": "",
    "data-paused": !paused && !scope?.paused && inView && pageVisible ? undefined : "",
    // glowyx isn't a utility: it marks the element as ours. A data-slot would too, but styles.css
    // takes the size and weight off a heading that has one.
    className: cn(
      "glowyx bg-[length:200%_auto] bg-[linear-gradient(90deg,var(--glowyx-gradient-text-colors))] bg-clip-text text-transparent",
      // Room for a slanted letter that leans out: the gradient is only painted inside the box. Any
      // more, and a 72px heading would make a page with 16px at its sides scroll sideways.
      "-ms-[0.22em] me-[var(--glowyx-gradient-text-end,-0.22em)] px-[0.22em]",
      // On paper the words take the colour of the text around them: browsers leave backgrounds out,
      // and here the background is the words.
      "print:bg-none print:text-inherit",
      className,
    ),
    style: {
      "--glowyx-gradient-text-colors": [...stops, stops[0]].join(", "),
      ...(duration !== undefined && { "--glowyx-gradient-text-duration": `${duration}s` }),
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
