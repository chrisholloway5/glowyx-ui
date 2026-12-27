"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

/** Lines as close as the dots would be too busy behind words. */
const gaps = { dots: 24, lines: 40 };

/**
 * Two lights, half a cycle apart: one front leaves as the other enters. `from` is where the delay puts
 * each at the start, so a still picture is the first frame. The first is halfway between the two ends
 * of the keyframes, with its front clear of a headline in the middle.
 */
const lights = [
  { from: "calc(14cqw - 19cqh)", delay: "calc(var(--glowyx-grid-pattern-duration)*-.5)" },
  { from: "calc(-94cqw - 38cqh)", delay: "0s" },
];

/** One of the three colours, as strong as its class says. */
const mixed = (i: number) =>
  `--glowyx-grid-pattern-light-${i}:color-mix(in oklab,var(--glowyx-grid-pattern-${i}) var(--glowyx-grid-pattern-mix-${i}),transparent);`;

const styles = [
  "[data-glowyx-grid-pattern][data-variant=dots]{--glowyx-grid-pattern-offset:0px;",
  "--glowyx-grid-pattern-rest:radial-gradient(circle,#000 calc(var(--glowyx-grid-pattern-dot-size,2px)*.375),transparent calc(var(--glowyx-grid-pattern-dot-size,2px)*.625));",
  // Larger than a dot at rest, with a halo: dots swell as the light arrives.
  "--glowyx-grid-pattern-lit:radial-gradient(circle,#000 calc(var(--glowyx-grid-pattern-dot-size,2px)*.7),#0000002e var(--glowyx-grid-pattern-dot-size,2px),transparent calc(var(--glowyx-grid-pattern-dot-size,2px)*3))}",
  // A pixel up and to the left, the first lines lie under the edge of the container.
  "[data-glowyx-grid-pattern][data-variant=lines]{--glowyx-grid-pattern-offset:-1px;",
  "--glowyx-grid-pattern-rest:linear-gradient(#000 var(--glowyx-grid-pattern-line,1px),transparent var(--glowyx-grid-pattern-line,1px)),linear-gradient(90deg,#000 var(--glowyx-grid-pattern-line,1px),transparent var(--glowyx-grid-pattern-line,1px));",
  "--glowyx-grid-pattern-lit:var(--glowyx-grid-pattern-rest)}",
  "[data-glowyx-grid-pattern] [data-grid-pattern-rest],[data-glowyx-grid-pattern] [data-grid-pattern-lit]{position:absolute;inset:0;",
  "-webkit-mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);mask-size:var(--glowyx-grid-pattern-gap) var(--glowyx-grid-pattern-gap);",
  "-webkit-mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset);mask-position:var(--glowyx-grid-pattern-offset) var(--glowyx-grid-pattern-offset)}",
  "[data-glowyx-grid-pattern] [data-grid-pattern-rest]{-webkit-mask-image:var(--glowyx-grid-pattern-rest);mask-image:var(--glowyx-grid-pattern-rest)}",
  "[data-glowyx-grid-pattern] [data-grid-pattern-lit]{container-type:size;-webkit-mask-image:var(--glowyx-grid-pattern-lit);mask-image:var(--glowyx-grid-pattern-lit)}",
  "[data-glowyx-grid-pattern][data-quiet]{-webkit-mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000);mask-image:radial-gradient(32rem 15rem,#0000004d 70%,#000)}",
  // The gradient leans, not the box: Firefox drew a turned box at 4 frames a second. 34.5cqh is how far
  // the lean of 20 degrees reaches over the whole height, so the front runs through the box's corner.
  "[data-glowyx-grid-pattern] [data-grid-pattern-light]{position:absolute;top:0;left:0;width:calc(72cqw + 37cqh);height:100%;will-change:transform;",
  "transform:translate3d(var(--glowyx-grid-pattern-from),0,0);",
  mixed(1),
  mixed(2),
  mixed(3),
  "background:linear-gradient(290deg,transparent 34.5cqh,",
  "var(--glowyx-grid-pattern-light-1) calc(34.5cqh + 1px) calc(34.5cqh + 10cqw),",
  "color-mix(in oklab,var(--glowyx-grid-pattern-light-1) 45%,transparent) calc(34.5cqh + 17cqw),",
  "var(--glowyx-grid-pattern-light-2) calc(34.5cqh + 26cqw) calc(34.5cqh + 32cqw),",
  "var(--glowyx-grid-pattern-light-3) calc(34.5cqh + 45cqw),",
  "color-mix(in oklab,var(--glowyx-grid-pattern-3) 1%,transparent) calc(34.5cqh + 67cqw))}",
  "@keyframes glowyx-grid-pattern-cross{from{transform:translate3d(calc(-94cqw - 38cqh),0,0)}to{transform:translate3d(122cqw,0,0)}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-grid-pattern] [data-grid-pattern-light]",
  "{animation:glowyx-grid-pattern-cross var(--glowyx-grid-pattern-duration) linear infinite;animation-delay:var(--glowyx-grid-pattern-delay)}}",
  "[data-glowyx-grid-pattern][data-paused] [data-grid-pattern-light]{animation-play-state:paused}",
].join("");

export interface GridPatternOwnProps {
  /** What the sheet is made of. Keep `"lines"` behind cards and large type, never behind a paragraph. Default `"dots"`. */
  variant?: "dots" | "lines" | undefined;
  /** Pixels from one dot or line to the next, from 8 to 400. Default `24` for dots, `40` for lines. */
  gap?: number | undefined;
  /** Fades the pattern to 30% behind text in the middle of the section. Default `true`. */
  quiet?: boolean | undefined;
  /** Three colours, from the light's crisp edge to its tail. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default `1`
   * (the light crosses in 27 seconds). Another speed while it moves puts it in another place.
   */
  speed?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}

/** No children: Grid Pattern lies behind the content, and its root is hidden from assistive tech. */
export type GridPatternProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> &
  GridPatternOwnProps;

/**
 * A sheet of dots or lines, lit from behind by a passing light. Put it first inside its parent,
 * which it fills, behind the rest of the content. The parent needs `position: relative; isolation:
 * isolate; overflow: hidden`, or `className="relative isolate overflow-hidden"` with Tailwind.
 */
export const GridPattern = forwardRef<HTMLElement, GridPatternProps>(function GridPattern(
  {
    variant = "dots",
    gap,
    quiet = true,
    colors,
    speed,
    paused = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const [first, second, third] = pickColors(colors, [cobalt, coral, sun]);
  const base = gaps[variant];

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-grid-pattern": "",
    "data-variant": variant,
    "data-quiet": quiet ? "" : undefined,
    "data-paused": pausedValue(stopped, running),
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    // Chromium lets the light past a rounded parent's corners unless the root has them too.
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "[--glowyx-grid-pattern-mix-1:75%]",
      "[--glowyx-grid-pattern-mix-2:calc(70%_-_10%_*_var(--glow-dark,0))]",
      "[--glowyx-grid-pattern-mix-3:calc(80%_-_35%_*_var(--glow-dark,0))]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: {
      "--glowyx-grid-pattern-1": first,
      "--glowyx-grid-pattern-2": second,
      "--glowyx-grid-pattern-3": third,
      "--glowyx-grid-pattern-gap": `${within(gap ?? base, 8, 400, base)}px`,
      "--glowyx-grid-pattern-duration": seconds(27 / rate),
      ...style,
    } as CSSProperties,
    children: (
      <>
        <div
          data-grid-pattern-rest=""
          className="glowyx bg-[var(--foreground,oklch(0.18_0.02_265))] opacity-[var(--glowyx-grid-pattern-strength,0.22)]"
        />
        <div data-grid-pattern-lit="">
          {lights.map(({ from, delay }) => (
            <div
              key={delay}
              data-grid-pattern-light=""
              style={
                {
                  "--glowyx-grid-pattern-from": from,
                  "--glowyx-grid-pattern-delay": delay,
                } as CSSProperties
              }
            />
          ))}
        </div>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-grid-pattern", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so Grid Pattern stays decorative and stray children cannot replace its sheets.
    props: mergeProps<"div">(props, own),
  });
});
