"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

/**
 * From left to right: the place of each source, how wide its beam opens, how far it leans, how far
 * it swings, and the seconds that takes, out and back. They lean away from each other, because
 * crossed beams add up to more light than the text over them can take. The first swings against the
 * others, so the fan opens and closes, and the times are unequal, so it never repeats itself soon.
 */
const beams = [
  { left: "4%", width: "22deg", lean: "-16deg", swing: "9deg", time: 20 },
  { left: "30%", width: "12deg", lean: "-28deg", swing: "-7deg", time: 27 },
  { left: "60%", width: "18deg", lean: "-40deg", swing: "-9deg", time: 34 },
];

/** One colour of the beam at its strength, or at a share of it. */
const light = (i: number, share = "") =>
  `color-mix(in oklab,var(--glowyx-beams-${i}) ${share ? `calc(var(--glowyx-beams-mix-${i})*${share})` : `var(--glowyx-beams-mix-${i})`},transparent)`;

/** A share of the way across the beam. */
const across = (share: number) => `calc(var(--glowyx-beams-width)*${share})`;

/**
 * A beam starts 24% above the section and its layer is 170% of it, so 73% of the way down the layer
 * is where the section ends. Light that went on past it would be cut off in a straight line.
 */
const fade = "radial-gradient(farthest-side at 50% 0,#000 40%,transparent 73%)";

const styles = [
  // `translate` applies before `rotate`, so each beam leans about its own source.
  "[data-glowyx-beams] [data-beams-beam]{position:absolute;top:-24%;height:170%;aspect-ratio:1;",
  "translate:-50% 0;transform-origin:50% 0;rotate:var(--glowyx-beams-lean)}",
  // The light swings on a child of its own: only `transform` changes, never the gradient.
  "[data-glowyx-beams] [data-beams-light]{position:absolute;inset:0;transform-origin:50% 0;will-change:transform;",
  "background:conic-gradient(from 180deg at 50% 0,transparent,",
  // The dip in the first colour before the second keeps purple out from between cobalt and coral.
  `${light(1)} .12deg,${light(1, ".45")} ${across(0.22)},${light(2)} ${across(0.42)},${light(3)} ${across(0.68)},`,
  // It ends in 1% of its own colour: Firefox draws a grey fringe towards plain transparent.
  "color-mix(in oklab,var(--glowyx-beams-3) 1%,transparent) var(--glowyx-beams-width),",
  "transparent calc(var(--glowyx-beams-width) + .1deg));",
  `-webkit-mask-image:${fade};mask-image:${fade}}`,
  "@keyframes glowyx-beams-swing{0%,100%{transform:rotate(0)}50%{transform:rotate(var(--glowyx-beams-swing))}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-beams] [data-beams-light]",
  "{animation:glowyx-beams-swing var(--glowyx-beams-duration) ease-in-out infinite}}",
  "[data-glowyx-beams][data-paused] [data-beams-light]{animation-play-state:paused}",
].join("");

export interface BeamsOwnProps {
  /** Three colours, from each beam's crisp edge to its soft side. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the beams where they are. Default `1`
   * (the first beam swings out and back in 20 seconds). Another speed while they move puts them in
   * another place.
   */
  speed?: number | undefined;
  /** Holds the beams where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}

/** No children: Beams lies behind the content it lights, and its root is hidden from assistive tech. */
export type BeamsProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> & BeamsOwnProps;

/**
 * Three beams of light that hang above a section and swing slowly across it. Put it first inside
 * its parent, which it fills, behind the rest of the content. The parent needs `position: relative;
 * isolation: isolate; overflow: hidden`, or `className="relative isolate overflow-hidden"` with
 * Tailwind.
 */
export const Beams = forwardRef<HTMLElement, BeamsProps>(function Beams(
  { colors, speed, paused = false, render, className, style, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const [first, second, third] = pickColors(colors, [cobalt, coral, sun]);

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-beams": "",
    "data-paused": pausedValue(stopped, running),
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    // Chromium lets the light past a rounded parent's corners unless the root has them too.
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      // As strong as the light can be while the theme's muted text keeps 4.5:1 on every pixel.
      "[--glowyx-beams-mix-1:calc(26%_+_8%_*_var(--glow-dark,0))]",
      "[--glowyx-beams-mix-2:calc(30%_-_4%_*_var(--glow-dark,0))]",
      "[--glowyx-beams-mix-3:calc(36%_-_31%_*_var(--glow-dark,0))]",
      className,
    ),
    style: {
      "--glowyx-beams-1": first,
      "--glowyx-beams-2": second,
      "--glowyx-beams-3": third,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {beams.map(({ left, width, lean, swing, time }) => (
          <div
            key={left}
            data-beams-beam=""
            style={
              {
                left,
                "--glowyx-beams-width": width,
                "--glowyx-beams-lean": lean,
                "--glowyx-beams-swing": swing,
                "--glowyx-beams-duration": seconds(time / rate),
              } as CSSProperties
            }
          >
            <div data-beams-light="" />
          </div>
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-beams", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so Beams stays decorative and stray children cannot replace its light.
    props: mergeProps<"div">(props, own),
  });
});
