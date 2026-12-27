"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef, useState } from "react";
import { useInView } from "../../hooks/use-in-view.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";

const defaultColors: readonly [string, string, string] = [
  "var(--glow-1, oklch(0.58 0.22 265))",
  "var(--glow-2, oklch(0.7 0.19 30))",
  "var(--glow-3, oklch(0.87 0.16 95))",
];

/** Seconds per drift cycle for each layer at speed 1. Unequal, so the layers never line up. */
const baseDurations = [20, 27, 34] as const;

// Opacity .35 is as strong as the light can be while the theme's muted text on it keeps 4.5:1, in
// both modes and in a section as large as a full HD screen, when the layers meet.
const styles = [
  "[data-glowyx-aurora] [data-aurora-layer]{position:absolute;width:70%;height:70%;border-radius:50%;",
  "background:radial-gradient(closest-side,var(--glowyx-aurora-color),transparent);",
  "filter:blur(var(--glowyx-aurora-blur,80px));opacity:var(--glowyx-aurora-strength,0.35);will-change:transform}",
  "[data-glowyx-aurora] [data-aurora-layer]:nth-child(1){left:-15%;top:-20%}",
  "[data-glowyx-aurora] [data-aurora-layer]:nth-child(2){right:-20%;top:5%;animation-direction:reverse}",
  "[data-glowyx-aurora] [data-aurora-layer]:nth-child(3){left:10%;bottom:-30%}",
  "@keyframes glowyx-aurora-drift{0%,100%{transform:translate3d(0,0,0) scale(1)}",
  "33%{transform:translate3d(12%,8%,0) scale(1.12)}66%{transform:translate3d(-10%,6%,0) scale(.92)}}",
  "@media (prefers-reduced-motion: no-preference){[data-glowyx-aurora] [data-aurora-layer]",
  "{animation:glowyx-aurora-drift var(--glowyx-aurora-duration) ease-in-out infinite}}",
  "[data-glowyx-aurora][data-paused] [data-aurora-layer]{animation-play-state:paused}",
].join("");

export interface AuroraOwnProps {
  /** One colour per layer. Default: the theme's three glow colours. */
  colors?: readonly [string, string, string] | undefined;
  /**
   * Drift speed multiplier: `2` is twice as fast, `0` or less holds the light where it is. Default
   * `1` (a 20-second cycle). Another speed while the light moves puts it in another place.
   */
  speed?: number | undefined;
  /** Holds the light where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
  /** Softness of the light, in pixels. Default `80`. */
  blur?: number | undefined;
}

/** No children: Aurora sits beside the content it lights, and its root is hidden from assistive tech. */
export type AuroraProps = Omit<useRender.ComponentProps<"div">, "ref" | "children"> &
  AuroraOwnProps;

function seconds(value: number): string {
  return `${Number(value.toFixed(2))}s`;
}

/**
 * Slowly drifting light for the background of a section. Put it first inside its parent, which it
 * fills, behind the rest of the content. The parent needs `position: relative; isolation: isolate;
 * overflow: hidden`, or `className="relative isolate overflow-hidden"` with Tailwind.
 */
export const Aurora = forwardRef<HTMLElement, AuroraProps>(function Aurora(
  { colors = defaultColors, speed = 1, paused = false, blur, render, className, style, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref);
  const pageVisible = usePageVisible();
  const scope = useMotionScope();
  const moves = speed > 0;
  // A still light keeps the pace it had: with another duration it would jump to another place.
  const [rate, setRate] = useState(moves ? speed : 1);
  if (moves && speed !== rate) setRate(speed);

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-aurora": "",
    "data-paused": moves && !paused && !scope?.paused && inView && pageVisible ? undefined : "",
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    // Chromium lets the light past a rounded parent's corners unless the root has them too.
    className: cn(
      "glowyx pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]",
      className,
    ),
    style: {
      ...(blur !== undefined && { "--glowyx-aurora-blur": `${blur}px` }),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {colors.map((color, i) => (
          <div
            // Three fixed layers: their order never changes.
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length, never reordered
            key={i}
            data-aurora-layer=""
            style={
              {
                "--glowyx-aurora-color": color,
                "--glowyx-aurora-duration": seconds((baseDurations[i] ?? 20) / rate),
              } as CSSProperties
            }
          />
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-aurora", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so Aurora stays decorative and stray children cannot replace its layers.
    props: mergeProps<"div">(props, own),
  });
});
