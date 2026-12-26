"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  type CSSProperties,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds, within } from "../../lib/effect-numbers.js";

/** Seconds from one pulse to the next. Three of them, with their last ring, end within five seconds. */
const PERIOD = 1.5;
/** Seconds from the first ring of a pulse to its last, however many there are. */
const SPREAD = 0.45;

const NAME = "glowyx-pulse-ring-leave";
const line = "[data-glowyx-pulse-ring] [data-pulse-ring-line]";
const asked = "[data-glowyx-pulse-ring][data-paused=asked] [data-pulse-ring-line]";

/**
 * A ring that far outside the edge, as a share of the whole way. The box grows and isn't scaled:
 * scaled, the ring round a wide pill would run far ahead at its ends.
 */
const away = (share: number) => {
  const by = `var(--glowyx-pulse-ring-distance)*${share}`;
  const size = `calc(100% + ${by}*2)`;
  return `x:calc(${by}*-1);y:calc(${by}*-1);width:${size};height:${size};rx:calc(var(--glowyx-pulse-ring-radius) + ${by});`;
};
/** The finished picture where nothing moves: one ring, half way. */
const still = `:first-of-type{animation:none;opacity:0.6;stroke-width:1.5px;${away(0.5)}}`;

const styles = [
  `${line}{x:0;y:0;width:100%;height:100%;rx:var(--glowyx-pulse-ring-radius);`,
  "fill:none;stroke:var(--glowyx-pulse-ring-color);stroke-width:2px;opacity:0}",
  // In dark mode the light of the first one spreads a little.
  `${line}:first-of-type{filter:drop-shadow(0 0 3px `,
  "color-mix(in oklab,var(--glowyx-pulse-ring-color) calc(var(--glow-dark,0)*80%),transparent))}",
  `@keyframes ${NAME}{12%{opacity:0.9}100%{opacity:0;stroke-width:0.5px;${away(1)}}}`,
  "@media (prefers-reduced-motion: no-preference) and (forced-colors: none){",
  `${line}{animation:${NAME} var(--glowyx-pulse-ring-period) cubic-bezier(0.2,0.6,0.4,1) `,
  "var(--glowyx-pulse-ring-delay) var(--glowyx-pulse-ring-repeat) both}",
  `[data-glowyx-pulse-ring][data-paused] [data-pulse-ring-line]{animation-play-state:paused}}`,
  `${asked}{animation:none}${asked}${still}`,
  `@media (prefers-reduced-motion: reduce){${line}${still}}`,
  `@media (forced-colors: active){${line}{stroke:CanvasText}${line}${still}}`,
].join("");

export interface PulseRingOwnProps {
  /** The rings' colour, any CSS colour. Default `"var(--primary)"`. */
  color?: string | undefined;
  /** Rings in each pulse, from 1 to 4. They leave one after the other. Default `2`. */
  rings?: number | undefined;
  /** How far the rings go out, in pixels, from 2 to 100. Default `10`. */
  distance?: number | undefined;
  /**
   * Speed multiplier: `2` is twice as fast, `0` or less does what `paused` does. Default `1`: a pulse
   * every 1.5 seconds.
   */
  speed?: number | undefined;
  /** How many pulses there are before it comes to rest. `3` end within five seconds. Default `Infinity`. */
  repeat?: number | undefined;
  /**
   * Whether there is something to notice. When it turns `false`, the rings that are under way finish.
   * When it turns `true` again, the pulses start anew. Default `true`.
   */
  active?: boolean | undefined;
  /** Shows one still ring instead. Default `false`. */
  paused?: boolean | undefined;
}

export type PulseRingProps = Omit<UseRenderComponentProps<"span">, "ref" | "color"> &
  PulseRingOwnProps;

/** The radius of an element's corners, in pixels, as far as the element has room for it. */
function radiusOf(element: HTMLElement): number {
  const radius = getComputedStyle(element).borderTopLeftRadius;
  const most = Math.min(element.offsetWidth, element.offsetHeight) / 2;
  const size = Number.parseFloat(radius) || 0;
  return Math.min(most, radius.endsWith("%") ? (size / 50) * most : size);
}

/**
 * Rings that spread from one small thing people should notice: a call button, a dot on a map. They lie
 * behind it, take its shape and no space. They say nothing in words, so the thing needs a name of its
 * own.
 */
export const PulseRing = forwardRef<HTMLElement, PulseRingProps>(function PulseRing(
  {
    color = "var(--primary, oklch(0.5 0.22 265))",
    rings = 2,
    distance = 10,
    speed,
    repeat = Number.POSITIVE_INFINITY,
    active = true,
    paused = false,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const scope = useMotionScope();
  const { rate, stopped } = useSpeed(speed, paused || scope?.paused === true);
  const running = useRunning(ref, stopped);
  const count = Math.round(within(rings, 1, 4, 2));
  const pulses = repeat < Number.POSITIVE_INFINITY ? Math.max(1, Math.round(repeat)) : "infinite";

  /** The child's corners. Unknown on the server, where nothing pulses yet. */
  const [radius, setRadius] = useState<number | null>(null);
  /** Whether rings are drawn, and which time: new ones start from the beginning. */
  const [round, setRound] = useState({ on: active, time: 0 });
  const start = useCallback(() => setRound(({ time }) => ({ on: true, time: time + 1 })), []);
  /** Somebody asked for it anew while the last rings were still under way. */
  const again = useRef(false);

  const measure = useCallback(() => {
    const root = ref.current;
    const child = root?.firstElementChild;
    // Text alone has no element of its own.
    if (root) setRadius(radiusOf(child instanceof HTMLElement ? child : root));
  }, []);
  useIsomorphicLayoutEffect(measure, [measure]);
  useAttach(
    ref,
    useCallback(
      (root: HTMLElement) => {
        if (typeof ResizeObserver !== "function") return;
        const sizes = new ResizeObserver(measure);
        sizes.observe(root);
        return () => sizes.disconnect();
      },
      [measure],
    ),
  );

  /** The rings that move. There are none while it stands still, or with reduced motion. */
  const moving = useCallback(
    () =>
      (ref.current?.getAnimations?.({ subtree: true }) ?? []).filter(
        (one) => (one as CSSAnimation).animationName === NAME && one.playState !== "finished",
      ),
    [],
  );

  const before = useRef({ active, pulses });
  useEffect(() => {
    const was = before.current;
    before.current = { active, pulses };
    if (was.active === active && was.pulses === pulses) return;
    const rings = moving();
    again.current = active && rings.length > 0 && !was.active;
    if (active) {
      if (!rings.length) start();
      return;
    }
    for (const ring of rings) {
      const { currentIteration } = ring.effect?.getComputedTiming() ?? {};
      ring.effect?.updateTiming({ iterations: (currentIteration ?? 0) + 1 });
    }
    if (!rings.length) setRound(({ time }) => ({ on: false, time }));
  }, [active, pulses, moving, start]);

  const end = (event: AnimationEvent) => {
    if (event.animationName !== NAME || moving().length) return;
    if (again.current) start();
    else setRound(({ time }) => ({ on: false, time }));
    again.current = false;
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, {
      "data-glowyx-pulse-ring": "",
      "data-paused": pausedValue(stopped, running),
      className: cn("glowyx relative isolate inline-flex max-w-full", className),
      style: {
        "--glowyx-pulse-ring-color": color,
        "--glowyx-pulse-ring-distance": `${within(distance, 2, 100, 10)}px`,
        "--glowyx-pulse-ring-period": seconds(PERIOD / rate),
        "--glowyx-pulse-ring-repeat": pulses,
        "--glowyx-pulse-ring-radius": `${radius ?? 0}px`,
        ...style,
      } as CSSProperties,
      children: (
        <>
          {children}
          {round.on && radius !== null && (
            <svg
              // Anew with another number of rings: one that comes later would be out of step for good.
              key={`${round.time} ${count}`}
              aria-hidden="true"
              className="glowyx pointer-events-none absolute inset-0 -z-10 size-full overflow-visible print:hidden"
              onAnimationEnd={end}
            >
              {Array.from({ length: count }, (_, i) => (
                <rect
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ring is its place in the pulse
                  key={i}
                  data-pulse-ring-line=""
                  style={
                    {
                      "--glowyx-pulse-ring-delay": seconds(
                        (i * SPREAD) / Math.max(1, count - 1) / rate,
                      ),
                    } as CSSProperties
                  }
                />
              ))}
            </svg>
          )}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-pulse-ring", precedence: "default" }}>{styles}</style>
        </>
      ),
    } as Record<string, unknown>),
  });
});
