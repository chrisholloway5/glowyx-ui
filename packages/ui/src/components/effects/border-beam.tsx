"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";

const glows = [cobalt, coral, sun];

// The ring's mask leaves only the part of its lights that lies on the border. Chrome before 120 knows
// the prefixed form alone.
const styles = [
  "[data-border-beam-ring]{--glowyx-border-beam-size:var(--glowyx-border-beam-ring-size,40px);",
  "position:absolute;inset:0;box-sizing:border-box;border-radius:inherit;padding:var(--glowyx-border-beam-width);",
  "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;",
  "mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
  "[data-border-beam-spill]{--glowyx-border-beam-size:var(--glowyx-border-beam-spill-size,120px);",
  "position:absolute;inset:0;border-radius:inherit;overflow:hidden}",
  "[data-border-beam-light]{position:absolute;left:0;top:0;",
  "width:var(--glowyx-border-beam-size);height:var(--glowyx-border-beam-size);",
  "margin:calc(var(--glowyx-border-beam-size) / -2);border-radius:50%;",
  "background:radial-gradient(closest-side,var(--glowyx-border-beam-color),transparent);",
  "opacity:var(--glowyx-border-beam-alpha);transform:translate(0,var(--glowyx-border-beam-rest));will-change:transform}",
  "[data-border-beam-spill] [data-border-beam-light]{background:radial-gradient(closest-side,var(--glowyx-border-beam-color),",
  "color-mix(in oklab,var(--glowyx-border-beam-color) 38%,transparent) 45%,transparent)}",
].join("");

export interface BorderBeamOwnProps {
  /** Colours from the head of the light to the end of its tail, any number. Default: the theme's cobalt, coral and sun glows. */
  colors?: readonly string[] | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default `1`:
   * 140 pixels a second, the same on every side.
   */
  speed?: number | undefined;
  /** Length of the light along the border, in pixels, from 20 to 620. Never more than 40% of the way round. Default `140`. */
  length?: number | undefined;
  /** Thickness of the lit line, in pixels, from 1 to 20. Default `2`. */
  width?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
}

/** No children: Border Beam lies on the element it outlines, and is hidden from assistive tech. */
export type BorderBeamProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  BorderBeamOwnProps;

/** One light: its place in the tail, 0 at the head and 1 at the end, and its opacity. */
interface Light {
  t: number;
  alpha: number;
}

/** The faint lights on the surface and the bright ones on the border, for a light of this length. */
function lightsOf(length: number): { spill: Light[]; ring: Light[] } {
  const under = Math.max(Math.ceil(length / 70) + 1, 3);
  const on = Math.min(Math.ceil(length / 16) + 1, 32);
  return {
    // Muted text keeps 4.5:1 under these, in both modes.
    spill: Array.from({ length: under }, (_, i) => ({
      t: 0.05 + (0.9 * i) / (under - 1),
      alpha: 0.2 - (0.08 * i) / (under - 1),
    })),
    ring: Array.from({ length: on }, (_, i) => ({
      t: i / (on - 1),
      alpha: 1 - (0.85 * i) / (on - 1),
    })),
  };
}

/** The colour at `t`, eased between two neighbours: most of the tail is pure, the blend between is short. */
function colorAt(colors: readonly string[], t: number): string {
  const x = t * (colors.length - 1);
  const i = Math.max(0, Math.min(Math.floor(x), colors.length - 2));
  const k = x - i;
  const from = colors[i] as string;
  const to = colors[i + 1] ?? from;
  return `color-mix(in oklab, ${to} ${Math.round(k * k * (3 - 2 * k) * 100)}%, ${from})`;
}

/**
 * A light that travels around the edge of a card or a button at one pace, and falls softly on the
 * surface as it passes. Put it last inside the element it outlines, which needs `position: relative`.
 */
export const BorderBeam = forwardRef<HTMLElement, BorderBeamProps>(function BorderBeam(
  { colors, speed, length = 140, width = 2, paused = false, render, className, style, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const long = within(length, 20, 620, 140);
  const thick = within(width, 1, 20, 2);
  const { stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const shades = colors?.length ? colors : glows;
  const { spill, ring } = lightsOf(long);

  const draw = ({ t, alpha }: Light, i: number) => (
    <i
      // A light's place in the tail is what it is, so the index names it.
      key={i}
      data-border-beam-light=""
      style={
        {
          "--glowyx-border-beam-color": colorAt(shades, t),
          "--glowyx-border-beam-alpha": Number(alpha.toFixed(3)),
          "--glowyx-border-beam-rest": `${Number((long * t).toFixed(1))}px`,
        } as CSSProperties
      }
    />
  );

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-border-beam": "",
    "data-paused": pausedValue(stopped, running),
    className: cn(
      "glowyx pointer-events-none absolute inset-0 rounded-[inherit]",
      "forced-colors:hidden print:hidden",
      className,
    ),
    style: { "--glowyx-border-beam-width": `${thick}px`, ...style } as CSSProperties,
    children: (
      <>
        <span data-border-beam-spill="">{spill.map(draw)}</span>
        <span data-border-beam-ring="">{ring.map(draw)}</span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-border-beam", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so the light stays decoration and stray children cannot replace its pieces.
    props: mergeProps<"span">(props, own),
  });
});
