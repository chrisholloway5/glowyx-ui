"use client";

import { cn } from "cn";
import { type CSSProperties, useRef } from "react";
import {
  type BackgroundQuiet,
  type BackgroundTone,
  backgroundClasses,
  quietAttribute,
  toneColors,
} from "../lib/background-frame.js";
import { useReducedMotion } from "./use-reduced-motion.js";
import { pausedValue, useRunning, useSpeed } from "./use-running.js";

export interface BackgroundOptions {
  /** The root is `[data-glowyx-<slug>]`, and its variables begin with `--glowyx-<slug>-`. */
  slug: string;
  /** How many colours it draws with, `0` for a background that has none. Default `3`. */
  count?: number | undefined;
  /** The five props as the caller gave them. Their defaults are those of `background-frame`. */
  speed?: number | undefined;
  paused?: boolean | undefined;
  tone?: BackgroundTone | undefined;
  colors?: readonly string[] | undefined;
  /** The one without a default here: a component with a quiet zone writes `quiet = true` itself. */
  quiet?: BackgroundQuiet | undefined;
  /** The caller's, after which nothing comes. Classes of the component's own stand before it. */
  className?: string | undefined;
  style?: CSSProperties | undefined;
}

/**
 * What every background that moves would otherwise repeat: its root's props, whether it moves now, how
 * fast and in which colours. One that never moves takes `background-frame` alone, and stays a server
 * component.
 *
 * ```tsx
 * const { ref, root, rate } = useBackground({ slug: "sky", speed, paused, tone, colors, className, style });
 * return useRender({
 *   defaultTagName: "div",
 *   render,
 *   ref: [forwardedRef, ref],
 *   props: mergeProps<"div">(props, root, {
 *     style: { "--glowyx-sky-duration": seconds(24 / rate), ...style } as CSSProperties,
 *     children: …,
 *   }),
 * });
 * ```
 *
 * `root` comes after the caller's props, so that the background stays decoration, and what the component
 * adds comes last. With CSS alone, `root` and `rate` are all it takes. A canvas or a shader takes
 * `running`, which is `false` with reduced motion too, and draws one still picture while `reduced`.
 */
export function useBackground({
  slug,
  count = 3,
  speed,
  paused,
  quiet,
  tone,
  colors,
  className,
  style,
}: BackgroundOptions) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed, paused);
  const reduced = useReducedMotion();
  const running = useRunning(ref, stopped || reduced);
  const drawn = toneColors(tone, colors, count);

  const root: Record<string, unknown> = {
    "aria-hidden": "true",
    [`data-glowyx-${slug}`]: "",
    "data-quiet": quietAttribute(quiet),
    "data-paused": pausedValue(stopped, running),
    className: cn(backgroundClasses, className),
    style: {
      ...Object.fromEntries(drawn.map((color, i) => [`--glowyx-${slug}-${i + 1}`, color])),
      ...style,
    },
  };

  return { ref, root, rate, running, stopped, reduced, colors: drawn };
}
