"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";

// Where nothing moves the words are plain text: in a tall block the slant of the waiting light would
// leave letters of the first lines lit.
const plain = "background-image:none;-webkit-text-fill-color:currentColor";

// The light crosses in the first 60% of a cycle and then rests outside the text. The two rules for
// data-paused stand outside @media, in this order: the second has the last word on what was asked.
const styles = [
  "@keyframes glowyx-shimmer-text-sweep{0%{background-position:var(--glowyx-shimmer-text-from,100%) 0}60%,100%{background-position:var(--glowyx-shimmer-text-to,0%) 0}}",
  "@media screen and (prefers-reduced-motion: no-preference){[data-glowyx-shimmer-text]{animation:glowyx-shimmer-text-sweep var(--glowyx-shimmer-text-time) cubic-bezier(.45,0,.55,1) infinite}}",
  "[data-glowyx-shimmer-text][data-paused]{animation-play-state:paused}",
  `[data-glowyx-shimmer-text][data-paused=asked]{animation:none;${plain}}`,
  `@media (prefers-reduced-motion: reduce),(scripting: none){[data-glowyx-shimmer-text]{${plain}}}`,
  // Our own components, such as Kbd and Badge, cover the painted words with a background.
  "[data-glowyx-shimmer-text] [data-slot]{-webkit-text-fill-color:currentColor}",
].join("");

export interface ShimmerTextOwnProps {
  /** Two colours: the body of the light, and its front edge. Default: the theme's cobalt and coral, deepened to stay readable. */
  colors?: readonly string[] | undefined;
  /** Seconds per cycle: the light crosses, then rests. A bigger number is slower. Default `3.2`. */
  duration?: number | undefined;
  /** Put the light out until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
}

export type ShimmerTextProps = Omit<UseRenderComponentProps<"span">, "ref"> & ShimmerTextOwnProps;

/** Muted text with a light that crosses it, rests, and crosses again. The words stay ordinary, selectable text. */
export const ShimmerText = forwardRef<HTMLElement, ShimmerTextProps>(function ShimmerText(
  { colors, duration, paused = false, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const still = useStopped(paused);
  const stopped = still || (duration !== undefined && safeSeconds(duration) === 0);
  const running = useRunning(ref, stopped);
  // Between the two the blend is lighter than either. With coral at 70% it would fall below 4.5:1.
  const [body, edge] = pickColors(colors, [deepen(cobalt, 90), deepen(coral, 68)]);

  const own: Record<string, unknown> = {
    "data-glowyx-shimmer-text": "",
    "data-paused": pausedValue(stopped, running),
    className: cn(
      // The words are see-through by their fill, so that currentColor still paints the gradient.
      "glowyx bg-clip-text bg-no-repeat text-muted-foreground [-webkit-text-fill-color:transparent]",
      // From its tail to its front: the light rises for 3.2em, and ends in a crisp edge.
      "bg-[linear-gradient(var(--glowyx-shimmer-text-angle,105deg),currentColor_calc(50%_-_2.6em),var(--glowyx-shimmer-text-body)_calc(50%_+_0.6em),var(--glowyx-shimmer-text-edge)_calc(50%_+_1.2em),var(--glowyx-shimmer-text-edge)_calc(50%_+_1.7em),currentColor_calc(50%_+_1.75em))]",
      // The 7em is the room in which the light waits outside the text.
      "bg-[length:calc(200%_+_7em)_100%] bg-[position:var(--glowyx-shimmer-text-from,100%)_0]",
      "rtl:[--glowyx-shimmer-text-angle:-105deg] rtl:[--glowyx-shimmer-text-from:0%] rtl:[--glowyx-shimmer-text-to:100%]",
      // Room for slanted letters and for tails: the gradient is only painted inside the box.
      "-ms-[0.22em] me-(--glowyx-shimmer-text-end) px-[0.22em] py-[0.15em]",
      // Firefox takes that room off the line before the margin gives it back, so in a box that is as wide
      // as its words the last one went onto a second line. A percentage is nothing while a box looks for
      // its width: there the box takes the room in, and everywhere else this is -0.22em too.
      "[--glowyx-shimmer-text-end:-0.22em] supports-[-moz-appearance:none]:[--glowyx-shimmer-text-end:max(-0.22em,-100%)]",
      "selection:[-webkit-text-fill-color:currentColor]",
      "forced-colors:bg-none forced-colors:[-webkit-text-fill-color:currentColor]",
      // Browsers leave backgrounds out of a printed page, and here the background is the words.
      "print:bg-none print:[-webkit-text-fill-color:currentColor]",
      className,
    ),
    style: {
      "--glowyx-shimmer-text-body": body,
      "--glowyx-shimmer-text-edge": edge,
      "--glowyx-shimmer-text-time":
        duration === undefined ? "var(--glowyx-shimmer-text-duration,3.2s)" : seconds(duration),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-shimmer-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
