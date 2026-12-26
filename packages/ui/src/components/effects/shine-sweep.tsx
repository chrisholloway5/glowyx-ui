"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useInterval } from "../../hooks/use-interval.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { pausedValue, useStopped } from "../../hooks/use-running.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { safeSeconds, within } from "../../lib/effect-numbers.js";
import { cobalt, sun } from "../../lib/glow.js";

// Physical sides: left-0. The band is moved from there in pixels, in either direction of writing.

/** What answers a pointer as one thing, however deep in it the light lies. */
const control = "a,button,summary,[role=button]";

/**
 * White, with a cool edge and a warm one: on a white surface these are what people see of it. Both
 * come and go in two steps, or they would be ribbons of their own.
 */
const edge = (glow: string, percent: number) => `color-mix(in oklab, ${glow} ${percent}%, white)`;
const faint = (glow: string) => `color-mix(in oklab, ${edge(glow, 50)} 35%, transparent)`;
const light = [
  "transparent",
  `${faint(cobalt)} 14%`,
  `${edge(cobalt, 50)} 32%`,
  "white 46% 54%",
  `${edge(sun, 60)} 68%`,
  `${faint(sun)} 86%`,
  "transparent",
].join(", ");

export interface ShineSweepOwnProps {
  /**
   * What sets it off. `"hover"`: a pointer or the keyboard's focus that comes to the link or button
   * around it, or without one to the element it lies in. `"view"`: the first time it is seen.
   * `"interval"`: again and again. Default `"hover"`.
   */
  playOn?: "hover" | "view" | "interval" | undefined;
  /** Seconds from one pass to the next with `interval`, from 1. The first one waits as long. Default `5`. */
  interval?: number | undefined;
  /** Seconds for one pass. By default the element's width decides: half a second for a badge, up to 1.4. */
  duration?: number | undefined;
  /** How far the band leans, in degrees from upright, from -60 to 60. Default `20`. */
  angle?: number | undefined;
  /** How wide the band is, as a share of the element, from 0.05 to 1. Default `0.3`. */
  width?: number | undefined;
  /** One colour for the band. Default: white, with an edge of the theme's cobalt and one of its sun. */
  color?: string | undefined;
  /** How strong the light is, from 0 to 0.6. Default `0.35`. */
  intensity?: number | undefined;
  /** Starts no pass until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
}

/** No children: Shine Sweep lies on the element it lights, and is hidden from assistive tech. */
export type ShineSweepProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  ShineSweepOwnProps;

/**
 * One band of light that passes over a button, a badge, a card or a picture. Put it last inside the
 * element it lights, which needs `position: relative`.
 */
export const ShineSweep = forwardRef<HTMLElement, ShineSweepProps>(function ShineSweep(
  {
    playOn = "hover",
    interval = 5,
    duration,
    angle = 20,
    width = 0.3,
    color,
    intensity = 0.35,
    paused = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const band = useRef<HTMLSpanElement>(null);
  /** The newest pass. */
  const pass = useRef<Animation | null>(null);
  const stopped = useStopped(paused);
  const reduced = useReducedMotion();
  // Most of it: a light that passes on an edge of the window is seen by nobody.
  const seen = useInView(ref, { amount: 0.6 });
  const visible = usePageVisible();
  const running = seen && visible && !stopped;

  const share = within(width, 0.05, 1, 0.3);
  const lean = within(angle, -60, 60, 20);
  const strength = within(intensity, 0, 0.6, 0.35);

  const sweep = useStableCallback(() => {
    const root = ref.current;
    // A second pass on top of the first, or one that starts anew, would look like a fault.
    if (!root || !band.current?.animate || pass.current?.playState === "running") return;
    if (stopped || reduced) return;
    const { clientWidth: across, clientHeight: down } = root;
    if (!across) return;
    const way = getComputedStyle(root).direction === "rtl" ? -1 : 1;
    // Wholly outside at both ends, with the corners that the slant pushes out.
    const corner = (down / 2) * Math.tan((Math.abs(lean) * Math.PI) / 180) + 1;
    const ends = [-across * share - corner, across + corner];
    if (way < 0) ends.reverse();
    const at = (x = 0) => ({
      opacity: strength,
      transform: `translateX(${x.toFixed(1)}px) skewX(${-lean * way}deg)`,
    });
    const time = duration === undefined ? Math.min(1.4, 0.5 + across / 1000) : duration;
    pass.current = band.current.animate([at(ends[0]), at(ends[1])], {
      duration: safeSeconds(time) * 1000,
      easing: "cubic-bezier(.45,.05,.4,1)",
    });
  });

  const repeats = playOn === "interval";
  useInterval(sweep, repeats && running && !reduced ? within(interval, 1, 86_400, 5) * 1000 : null);

  const shown = useRef(false);
  useEffect(() => {
    if (playOn !== "view" || !running || shown.current) return;
    shown.current = true;
    sweep();
  }, [playOn, running, sweep]);

  const answers = playOn === "hover";
  const attach = useCallback(
    (root: HTMLElement) => {
      const host =
        answers && (root.parentElement?.closest<HTMLElement>(control) ?? root.parentElement);
      if (!host) return undefined;
      const start = () => {
        if (!host.matches(":disabled,[aria-disabled=true]")) sweep();
      };
      const enter = (event: PointerEvent) => {
        // A finger that taps or scrolls hovers over nothing.
        if (event.pointerType !== "touch") start();
      };
      const focus = ({ target, relatedTarget }: FocusEvent) => {
        // From one link of a card to the next it stays in the card.
        if (relatedTarget instanceof Node && host.contains(relatedTarget)) return;
        if (target instanceof Element && target.matches(":focus-visible")) start();
      };
      host.addEventListener("pointerenter", enter);
      host.addEventListener("focusin", focus);
      return () => {
        host.removeEventListener("pointerenter", enter);
        host.removeEventListener("focusin", focus);
      };
    },
    [answers, sweep],
  );
  useAttach(ref, attach);

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-shine-sweep": "",
    "data-paused": repeats ? pausedValue(stopped, running) : stopped ? "asked" : undefined,
    className: cn(
      "glowyx pointer-events-none absolute inset-0 overflow-clip rounded-[inherit]",
      "motion-reduce:hidden forced-colors:hidden print:hidden",
      className,
    ),
    style: {
      "--glowyx-shine-sweep-light": `linear-gradient(90deg, ${color ? `transparent, ${color}, transparent` : light})`,
      ...style,
    } as CSSProperties,
    children: (
      <span
        ref={band}
        data-shine-sweep-band=""
        className="glowyx absolute inset-y-0 left-0 opacity-0 [background:var(--glowyx-shine-sweep-light)]"
        style={{ width: `${share * 100}%` }}
      />
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Ours last: nobody can replace the light or its hiding from assistive tech by accident.
    props: mergeProps<"span">(props, own),
  });
});
