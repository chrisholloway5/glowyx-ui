"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useRender } from "../../hooks/use-render.js";
import { cardClasses } from "../../lib/card-classes.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

// The colours are printed under the paper and never move: the light shows the part it is near.
// The paper leaves the border bare, so the light is at full strength there.
const styles = [
  "[data-spotlight-card-light]{opacity:var(--glowyx-spotlight-card-light,0);",
  "--glowyx-spotlight-card-lamp:radial-gradient(circle var(--glowyx-spotlight-card-size)",
  " at var(--glowyx-spotlight-card-x,50%) var(--glowyx-spotlight-card-y,0px),black,transparent);",
  "-webkit-mask-image:var(--glowyx-spotlight-card-lamp);mask-image:var(--glowyx-spotlight-card-lamp);",
  "background:linear-gradient(120deg,var(--glowyx-spotlight-card-color-1) 20%,",
  "var(--glowyx-spotlight-card-color-2) 60%,var(--glowyx-spotlight-card-color-3) 95%)}",
  "[data-spotlight-card-paper]{background:inherit;",
  "opacity:calc(1 - var(--glowyx-spotlight-card-intensity))}",
  // Without the hook, under reduced motion or before hydration, the light only fades in and out.
  "[data-glowyx-spotlight-card]:not([data-following]) [data-spotlight-card-light]",
  "{transition:opacity .2s ease-out}",
  "[data-glowyx-spotlight-card]:not([data-following]):is(:focus-visible,:has(:focus-visible))",
  " [data-spotlight-card-light]{opacity:1}",
  "@media (hover:hover){[data-glowyx-spotlight-card]:not([data-following]):hover",
  " [data-spotlight-card-light]{opacity:1}}",
  "@media print,(forced-colors:active)",
  "{[data-spotlight-card-light],[data-spotlight-card-paper]{display:none}}",
].join("");

// Weaker in dark mode, where the theme's error text has less contrast to give away.
const ownIntensity = "calc(0.14 - 0.04 * var(--glow-dark, 0))";

export interface SpotlightCardOwnProps {
  /**
   * The colours hidden in the card, from its top left to its bottom right. Default: the theme's
   * three glow colours.
   */
  colors?: readonly string[] | undefined;
  /**
   * Radius of the light, in pixels, from 1 to 1000. It also reaches this far from outside. Default
   * `220`.
   */
  size?: number | undefined;
  /**
   * How much light the surface lets through, from 0 to 1. The edge always gets all of it. Default
   * `0.14`, and `0.1` in dark mode.
   */
  intensity?: number | undefined;
}

export type SpotlightCardProps = Omit<UseRenderComponentProps<"div">, "ref"> &
  SpotlightCardOwnProps;

/**
 * A Card with colour hidden in it, which the pointer lights up. Cards side by side share the light.
 * It takes the same parts as Card: `CardHeader`, `CardContent` and `CardFooter`.
 */
export const SpotlightCard = forwardRef<HTMLElement, SpotlightCardProps>(function SpotlightCard(
  { colors, size = 220, intensity = Number.NaN, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const radius = within(size, 1, 1000, 220);
  const [first, second, third] = pickColors(colors, [cobalt, coral, sun]);

  usePointerFollow(
    ref,
    ({ x, y, presence }) => {
      // On the light alone, so that the words in the card aren't styled again on every frame.
      const style = light.current?.style;
      if (!style) return;
      style.setProperty("--glowyx-spotlight-card-x", `${x.toFixed(1)}px`);
      style.setProperty("--glowyx-spotlight-card-y", `${y.toFixed(1)}px`);
      style.setProperty("--glowyx-spotlight-card-light", presence.toFixed(3));
      if (presence !== 0) return;
      // Without motion the light rests at the top, not where the pointer left it.
      style.removeProperty("--glowyx-spotlight-card-x");
      style.removeProperty("--glowyx-spotlight-card-y");
    },
    { reach: radius, focus: true },
  );

  const own: Record<string, unknown> = {
    "data-slot": "card",
    "data-glowyx-spotlight-card": "",
    className: cn(cardClasses, "relative isolate", className),
    style: {
      "--glowyx-spotlight-card-size": `${radius}px`,
      "--glowyx-spotlight-card-intensity": Number.isNaN(intensity)
        ? ownIntensity
        : within(intensity, 0, 1, 0),
      "--glowyx-spotlight-card-color-1": first,
      "--glowyx-spotlight-card-color-2": second,
      "--glowyx-spotlight-card-color-3": third,
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span
          ref={light}
          data-spotlight-card-light=""
          aria-hidden="true"
          className="glowyx pointer-events-none absolute -inset-px -z-20 rounded-[inherit]"
        />
        <span
          data-spotlight-card-paper=""
          aria-hidden="true"
          className="glowyx pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        />
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-spotlight-card", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so nothing takes the place of the light by accident.
    props: mergeProps<"div">(props, own),
  });
});
