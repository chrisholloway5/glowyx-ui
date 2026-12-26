"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  type FocusEvent,
  forwardRef,
  isValidElement,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";

/** Seconds for a round at speed 1. */
const ROUND = 30;
/** Seconds to glide to rest, and back to full pace. */
const REST = 0.3;
/** How large an item is at the far side of an orbit with depth. */
const FAR = 0.82;

const place = "[data-orbit-place]";
const item = "[data-orbit-item]";
const both = (before: string) => `${before} ${place},${before} ${item}`;
const deep = "[data-glowyx-orbit][data-depth] [data-orbit-round]";
const spread = "transition:transform 0.6s cubic-bezier(0.2,0.7,0.2,1);";

// Each place turns round the middle, and the item in it turns back by the same angle, so that it stays
// upright. `transform` holds where it stands and `rotate` how far the ring has gone: they add up, and
// a new item changes only the first.
const styles = [
  "@keyframes glowyx-orbit-turn{from{rotate:0deg}to{rotate:360deg}}",
  "@keyframes glowyx-orbit-swing{from{rotate:calc(var(--glowyx-orbit-swing)*-1)}to{rotate:var(--glowyx-orbit-swing)}}",
  `@keyframes glowyx-orbit-near{0%,100%{scale:${FAR}}50%{scale:1}}`,
  "@keyframes glowyx-orbit-front{0%{z-index:-1}25%{z-index:1}75%,100%{z-index:-1}}",
  `${place}{transform:rotate(var(--glowyx-orbit-at))}`,
  `${item}{transform:rotate(calc(var(--glowyx-orbit-at)*-1))}`,
  `[data-glowyx-orbit][data-depth] ${place}{z-index:var(--glowyx-orbit-layer)}`,
  `[data-glowyx-orbit][data-depth] ${item}{scale:var(--glowyx-orbit-near)}`,
  "@media (prefers-reduced-motion: no-preference){",
  `${place}{${spread}animation:var(--glowyx-orbit-path) var(--glowyx-orbit-time) var(--glowyx-orbit-lag) infinite var(--glowyx-orbit-way)}`,
  `${item}{${spread}animation:var(--glowyx-orbit-path) var(--glowyx-orbit-time) var(--glowyx-orbit-lag) infinite var(--glowyx-orbit-back)}`,
  `${deep} ${place}{animation-name:glowyx-orbit-turn,glowyx-orbit-front;animation-timing-function:linear,step-end;`,
  "animation-direction:var(--glowyx-orbit-way);animation-delay:0s,var(--glowyx-orbit-phase)}",
  `${deep} ${item}{animation-name:glowyx-orbit-turn,glowyx-orbit-near;animation-timing-function:linear,ease-in-out;`,
  "animation-direction:var(--glowyx-orbit-back),var(--glowyx-orbit-way);animation-delay:0s,var(--glowyx-orbit-phase)}}",
  `${both("[data-glowyx-orbit][data-paused]")},${both("[data-orbit-still]")}{animation-play-state:paused}`,
].join("");

/** The animations that move an orbit or one of its rings. None with reduced motion. */
const clocks = (element: Element | null): CSSAnimation[] =>
  ((element?.getAnimations?.({ subtree: true }) ?? []) as CSSAnimation[]).filter((one) =>
    one.animationName?.startsWith("glowyx-orbit-"),
  );

/**
 * Keeps every item where it is when a round takes another time or goes the other way: by itself, a new
 * duration or direction makes it jump.
 */
function useSteadyPlace(ref: RefObject<Element | null>, time: number, reverse = false) {
  const last = useRef({ time, reverse });
  useIsomorphicLayoutEffect(() => {
    const factor = time / last.current.time;
    const turned = reverse !== last.current.reverse;
    last.current = { time, reverse };
    if (factor === 1 && !turned) return;
    for (const clock of clocks(ref.current)) {
      const at = Number(clock.currentTime) * factor;
      // There and back, after which a swing is where it was as well.
      const whole = 2 * Number(clock.effect?.getComputedTiming().duration);
      clock.currentTime = turned && whole ? whole - (at % whole) : at;
    }
  }, [ref, time, reverse]);
}

/** Brings a ring's animations in step. One that begins later than the others would lag behind them for good. */
function align(ring: Element | null) {
  const [lead, ...others] = clocks(ring).sort(
    (a, b) => Number(b.currentTime) - Number(a.currentTime),
  );
  if (!lead) return;
  for (const clock of others) {
    if (clock.currentTime === lead.currentTime) continue;
    clock.currentTime = lead.currentTime;
    clock.playbackRate = lead.playbackRate;
  }
}

export interface OrbitOwnProps {
  /**
   * Speed multiplier for all rings: `2` is twice as fast, `0` or less does what `paused` does. Default
   * `1`: a round in 30 seconds.
   */
  speed?: number | undefined;
  /**
   * Lets items pass behind the middle on the upper half of a ring, a little smaller, and in front of it
   * on the lower half. Default `false`.
   */
  depth?: boolean | undefined;
  /** Holds everything where it is. Default `false`. */
  paused?: boolean | undefined;
}

export type OrbitProps = Omit<UseRenderComponentProps<"div">, "ref"> & OrbitOwnProps;

/**
 * Things that circle round something in the middle. It is a square as wide as its place, and holds one
 * `OrbitRing` for each circle; everything else in it stands in the middle. It glides to rest under the
 * pointer and while the keyboard is in it.
 */
export const Orbit = forwardRef<HTMLElement, OrbitProps>(function Orbit(
  { speed, depth = false, paused = false, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const scope = useMotionScope();
  const { rate, stopped } = useSpeed(speed, paused || scope?.paused === true);
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();
  useSteadyPlace(ref, 1 / rate);
  // Depth has animations of its own, and may come while the rings are on their way.
  useIsomorphicLayoutEffect(() => {
    for (const ring of ref.current?.querySelectorAll("[data-orbit-ring]") ?? []) align(ring);
  }, [depth]);

  /** 0 at rest, 1 at full pace. */
  const pace = useRef(1);
  /** Where `pace` rests, 0 or 1, or -1 while it is on its way. */
  const [arrived, setArrived] = useState(1);
  const holds = useRef({ pointer: false, focus: false });
  const [held, setHeld] = useState(false);
  const goal = held ? 0 : 1;

  const hold = useCallback((by: { pointer?: boolean; focus?: boolean }) => {
    Object.assign(holds.current, by);
    const now = holds.current.pointer || holds.current.focus;
    setHeld(now);
    setArrived(pace.current === (now ? 0 : 1) ? pace.current : -1);
  }, []);

  const setPace = useCallback(() => {
    // Never 0: Chromium draws an animation that is paused at rate 0 at its first frame.
    for (const clock of clocks(ref.current)) clock.playbackRate = Math.max(pace.current, 0.001);
  }, []);

  useFrame(
    (delta) => {
      pace.current = held
        ? Math.max(0, pace.current - delta / REST)
        : Math.min(1, pace.current + delta / REST);
      setPace();
      if (pace.current === goal) setArrived(goal);
    },
    running && !reduced && arrived !== goal,
  );

  useAttach(
    ref,
    useCallback(
      (root: HTMLElement) => {
        // Not React's own: to them a dialog that an item opens is inside, wherever it stands.
        const enter = (event: PointerEvent) => {
          if (event.pointerType !== "touch") hold({ pointer: true });
        };
        const leave = () => hold({ pointer: false });
        root.addEventListener("pointerenter", enter);
        root.addEventListener("pointerleave", leave);
        // Somebody who tabbed into it before the script came keeps it still.
        if (root.querySelector(":focus-visible")) hold({ focus: true });
        return () => {
          root.removeEventListener("pointerenter", enter);
          root.removeEventListener("pointerleave", leave);
          hold({ pointer: false, focus: false });
        };
      },
      [hold],
    ),
  );
  // An item that is taken away with the focus on it sends no blur.
  useEffect(() => {
    if (holds.current.focus && !ref.current?.matches(":focus-within")) hold({ focus: false });
  });

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // eslint-disable-next-line -- only its handlers read a ref, and nothing calls them while it renders
    props: mergeProps<"div">(props, {
      "data-glowyx-orbit": "",
      "data-depth": depth ? "" : undefined,
      "data-paused": pausedValue(stopped, running && !(held && arrived === 0)),
      onFocus: ({ target }: FocusEvent<HTMLElement>) => {
        // A link keeps the focus after a click with the mouse, and nothing would move again.
        if (ref.current?.contains(target)) hold({ focus: target.matches(":focus-visible") });
      },
      onBlur: ({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) => {
        if (!(relatedTarget instanceof Node && currentTarget.contains(relatedTarget))) {
          hold({ focus: false });
        }
      },
      // One that was hidden and is shown again has new animations, at full pace.
      onAnimationStart: setPace,
      className: cn(
        "glowyx @container relative isolate box-border flex aspect-square w-full flex-col items-center justify-center",
        className,
      ),
      style: { "--glowyx-orbit-rate": rate, ...style } as CSSProperties,
      children: (
        <>
          {/* At its brightest, `muted-foreground` keeps 4.5:1 on it in both modes: orbit.spec.ts measures it. */}
          <span
            aria-hidden="true"
            className="glowyx pointer-events-none absolute inset-[22%] -z-30 rounded-full print:hidden"
            style={{
              backgroundImage: `radial-gradient(closest-side,color-mix(in oklab,${cobalt} 22%,transparent),transparent)`,
            }}
          />
          {children}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-orbit", precedence: "default" }}>{styles}</style>
        </>
      ),
    } as Record<string, unknown>),
  });
});

export interface OrbitRingOwnProps {
  /**
   * How large the ring is, from 0 to 1. At `1` its items touch the edge of the orbit from inside.
   * Default `1`.
   */
  radius?: number | undefined;
  /** Speed multiplier for this ring. `0` or less holds it still. Default `1`. */
  speed?: number | undefined;
  /** Turns against the clock. Default `false`. */
  reverse?: boolean | undefined;
  /** The circle that is drawn. Default `"solid"`. */
  line?: "solid" | "dashed" | "none" | undefined;
  /** Where the first item stands, in degrees clockwise from the top. Default `0`. */
  start?: number | undefined;
  /**
   * How much of the circle the items take, in degrees clockwise from `start`. With less than `360` they
   * swing to and fro on that part. Default `360`.
   */
  arc?: number | undefined;
  /**
   * The size of an item, in pixels, from 16 to 200. In a small orbit an item takes at most a fifth of
   * its width. Default `48`.
   */
  itemSize?: number | undefined;
}

export type OrbitRingProps = Omit<UseRenderComponentProps<"ul">, "ref" | "start"> &
  OrbitRingOwnProps;

/** As few digits as do, and the same on a server. */
const round = (value: number) => Number(value.toFixed(3));

/**
 * One circle. Each direct child is one item, and they spread evenly from the top clockwise. Without a
 * child it is a bare circle.
 */
export const OrbitRing = forwardRef<HTMLElement, OrbitRingProps>(function OrbitRing(
  {
    radius = 1,
    speed,
    reverse = false,
    line = "solid",
    start = 0,
    arc = 360,
    itemSize = 48,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(speed);
  const items = Children.toArray(children);
  const count = items.length;
  const part = within(arc, 1, 360, 360);
  const whole = part === 360;
  const step = part / Math.max(1, count);
  // A swing goes as far as its items leave room, and slows down at both ends.
  const time = (whole ? ROUND : Math.max(3, step / 8)) / rate;
  useSteadyPlace(ref, time, reverse);

  /** Which items there are. */
  const keys = items.map((child) => (isValidElement(child) ? child.key : "")).join();
  useIsomorphicLayoutEffect(() => align(ref.current), [keys]);

  const way = whole ? ["normal", "reverse"] : ["alternate", "alternate-reverse"];
  if (reverse) way.reverse();

  return useRender({
    defaultTagName: count ? "ul" : "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"ul">(props, {
      "data-orbit-ring": "",
      "data-orbit-round": whole ? "" : undefined,
      "data-orbit-still": stopped ? "" : undefined,
      // Safari takes a list without markers for no list. Without items there is nothing to say.
      ...(count ? { role: "list" } : { "aria-hidden": "true" }),
      className: cn(
        "glowyx pointer-events-none absolute m-0 box-border list-none rounded-full p-0",
        "inset-[calc(50%_-_var(--glowyx-orbit-radius)_*_(50%_-_var(--glowyx-orbit-size)_/_2))]",
        line !== "none" && [
          "before:absolute before:inset-0 before:-z-20 before:box-border before:rounded-full before:border before:border-border before:content-['']",
          // In dark mode the light comes from above, and the lower half of the circle fades.
          "before:[mask-image:linear-gradient(to_bottom,#000,rgb(0_0_0/calc(1_-_0.75*var(--glow-dark,0))))]",
        ],
        line === "dashed" && "before:border-dashed",
        className,
      ),
      style: {
        "--glowyx-orbit-radius": within(radius, 0, 1, 1),
        "--glowyx-orbit-size": `min(${within(itemSize, 16, 200, 48)}px,20cqi)`,
        "--glowyx-orbit-time": `calc(${seconds(time)}/var(--glowyx-orbit-rate,1))`,
        "--glowyx-orbit-path": whole
          ? "linear glowyx-orbit-turn"
          : "ease-in-out glowyx-orbit-swing",
        // A swing starts in its middle, where the server drew it.
        "--glowyx-orbit-lag": whole ? "0s" : "calc(var(--glowyx-orbit-time)*-0.5)",
        "--glowyx-orbit-swing": `${round(step / 2)}deg`,
        "--glowyx-orbit-way": way[0],
        "--glowyx-orbit-back": way[1],
        ...style,
      } as CSSProperties,
      children: count
        ? items.map((child, i) => {
            const at = start + (whole ? i : i + 0.5) * step;
            /** From 0 to 1, where in a round from the top it stands. */
            const share = (((at / 360) % 1) + 1) % 1;
            const near = (1 - Math.cos(share * 2 * Math.PI)) / 2;
            return (
              <li
                key={isValidElement(child) ? child.key : i}
                data-orbit-place=""
                // No wider than a line: a square that turns would stick out of the orbit with its corners.
                className="glowyx absolute inset-x-1/2 inset-y-0 m-0 box-border flex items-start justify-center p-0"
                style={
                  {
                    "--glowyx-orbit-at": `${round(at)}deg`,
                    "--glowyx-orbit-phase": `calc(var(--glowyx-orbit-time)*${round(reverse ? share - 1 : -share)})`,
                    "--glowyx-orbit-layer": share > 0.25 && share < 0.75 ? 1 : -1,
                    "--glowyx-orbit-near": round(FAR + (1 - FAR) * near),
                  } as CSSProperties
                }
              >
                {child}
              </li>
            );
          })
        : undefined,
    } as Record<string, unknown>),
  });
});

export type OrbitItemProps = Omit<UseRenderComponentProps<"div">, "ref">;

/**
 * An icon, a picture or a link on a ring, on a small disc that stays upright all the way round. Make it
 * a link with `render={<a href="…" />}`.
 */
export const OrbitItem = forwardRef<HTMLElement, OrbitItemProps>(function OrbitItem(
  { render, className, ...props },
  forwardedRef,
) {
  return useRender({
    defaultTagName: "div",
    render,
    ref: forwardedRef,
    props: mergeProps<"div">(props, {
      "data-orbit-item": "",
      className: cn(
        "glowyx pointer-events-auto box-border flex size-(--glowyx-orbit-size) shrink-0 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-card-foreground shadow-sm",
        "p-0 font-medium text-sm no-underline [font-family:inherit]",
        "[&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-1/2",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        className,
      ),
    } as Record<string, unknown>),
  });
});
