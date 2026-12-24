"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

/** How wide a window the swells fill, in pixels. */
const widest = 7680;

/**
 * The light under a crest, from the crest down: how far below it, how wide, how strong. Together
 * they are as strong as they can be while the theme's muted text keeps 4.5:1 on every pixel.
 */
const lights = [
  { below: 2, width: 22, className: "glowyx opacity-[calc(0.26_+_0.1_*_var(--glow-dark,0))]" },
  { below: 29, width: 24, className: "glowyx opacity-[calc(0.22_-_0.02_*_var(--glow-dark,0))]" },
  { below: 60, width: 34, className: "glowyx opacity-[calc(0.2_-_0.15_*_var(--glow-dark,0))]" },
];

/** Computed lengths need no more than a tenth of a pixel. */
const tenth = (value: number) => Number(value.toFixed(1));

/**
 * Far, middle, near. `rise` is the highest crest above the root's lower edge, `time` the seconds a
 * period takes, and `scale` the size of the light. `curves` is one period of the crest, which ends as
 * high as it begins, `start` below the swell's top. The colours come in one by one with nearness: all
 * three in each swell made nine stripes.
 */
const swells = [
  {
    period: 560,
    rise: 236,
    time: 34,
    leftward: true,
    scale: 0.65,
    colours: 1,
    start: 15.3,
    curves:
      "c46.7 9.4 93.3 12.1 140 8.8c46.7 -3.3 93.3 -6.1 140 -8.8c46.7 -2.7 93.3 -10.9 140 -14.2c46.7 -3.3 93.3 4.8 140 14.2",
  },
  {
    period: 720,
    rise: 176,
    time: 27,
    leftward: false,
    scale: 0.9,
    colours: 2,
    start: 25.1,
    curves:
      "c60 6.7 120 10.1 180 13.3c60 3.2 120 -0.2 180 -13.3c60 -13.1 120 -27.7 180 -24.5c60 3.2 120 17.8 180 24.5",
  },
  {
    period: 960,
    rise: 96,
    time: 20,
    leftward: true,
    scale: 1.3,
    colours: 3,
    start: 42.9,
    curves:
      "c80 18.6 160 18 240 14.2c80 -3.8 160 -3.1 240 -14.2c80 -11.1 160 -38.7 240 -42.5c80 -3.8 160 23.9 240 42.5",
  },
].map(({ period, rise, time, leftward, scale, colours, start, curves }) => {
  // The clip covers the widest window and the period that the swell slides by.
  const repeats = Math.ceil(widest / period) + 1;
  return {
    period,
    time,
    place: {
      top: `calc(100% - ${rise}px)`,
      left: leftward ? 0 : -period,
      width: `calc(100% + ${period}px)`,
      // Here and not in the CSS below: React 18 would escape its quotes there.
      clipPath: `path("M0 ${start}${curves.repeat(repeats)}V200H0Z")`,
      "--glowyx-waves-period": `${leftward ? -period : period}px`,
    },
    filter: `blur(${tenth(9 * scale)}px)`,
    // The strokes begin a period early, so that their blur has no pale end in the picture.
    paths: lights.slice(0, colours).map(({ below, width, className }) => ({
      d: `M-${period} ${tenth(start + below * scale)}${curves.repeat(repeats + 1)}`,
      width: tenth(width * scale),
      className,
    })),
  };
});

const styles = [
  "[data-glowyx-waves] [data-waves-swell]{position:absolute;height:200px;overflow:hidden;will-change:transform}",
  "[data-glowyx-waves] svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:none}",
  "[data-glowyx-waves] path:nth-child(1){stroke:var(--glowyx-waves-1)}",
  "[data-glowyx-waves] path:nth-child(2){stroke:var(--glowyx-waves-2)}",
  "[data-glowyx-waves] path:nth-child(3){stroke:var(--glowyx-waves-3)}",
  "@keyframes glowyx-waves-run{to{transform:translate3d(var(--glowyx-waves-period),0,0)}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-waves] [data-waves-swell]",
  "{animation:glowyx-waves-run var(--glowyx-waves-duration) linear infinite}}",
  "[data-glowyx-waves][data-paused] [data-waves-swell]{animation-play-state:paused}",
].join("");

export interface WavesOwnProps {
  /** Three colours, from the crest down. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the swells where they are. Default `1`
   * (the near swell repeats every 20 seconds). Another speed while they move puts them in another place.
   */
  speed?: number | undefined;
  /** Holds the swells where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
}

/** No children: Waves lies behind the content it lights, and its root is hidden from assistive tech. */
export type WavesProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> & WavesOwnProps;

/**
 * Slow swells of light along the bottom of a section. Put it first inside its parent, which it
 * fills, behind the rest of the content. The parent needs `position: relative; isolation: isolate;
 * overflow: hidden`, or `className="relative isolate overflow-hidden"` with Tailwind.
 */
export const Waves = forwardRef<HTMLElement, WavesProps>(function Waves(
  { colors, speed, paused = false, render, className, style, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const [first, second, third] = pickColors(colors, [cobalt, coral, sun]);

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-waves": "",
    "data-paused": pausedValue(stopped, running),
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    // Chromium lets the light past a rounded parent's corners unless the root has them too.
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: {
      "--glowyx-waves-1": first,
      "--glowyx-waves-2": second,
      "--glowyx-waves-3": third,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {swells.map(({ period, time, place, filter, paths }) => (
          <div
            key={period}
            data-waves-swell=""
            style={{ ...place, "--glowyx-waves-duration": seconds(time / rate) } as CSSProperties}
          >
            <svg aria-hidden="true" style={{ filter }}>
              {paths.map(({ d, width, className }) => (
                <path key={width} d={d} strokeWidth={width} className={className} />
              ))}
            </svg>
          </div>
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-waves", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so Waves stays decorative and stray children cannot replace its swells.
    props: mergeProps<"div">(props, own),
  });
});
