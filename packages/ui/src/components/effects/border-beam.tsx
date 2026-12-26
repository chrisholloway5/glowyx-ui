"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useEffect, useRef } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";

const glows = [cobalt, coral, sun];

/** Pixels a second at speed 1. */
const pace = 140;
/** The size of a light, in pixels, on the border and on the surface. build() makes both smaller in a small box. */
const ringSize = 40;
const spillSize = 120;
/** A light on the border is at least this many times as wide as the line. Smaller ones show as beads. */
const bold = 8;

// The ring's mask leaves only the part of its lights that lies on the border. Chrome before 120 knows
// the prefixed form alone.
const styles = [
  `[data-border-beam-ring]{--glowyx-border-beam-size:var(--glowyx-border-beam-ring-size,max(${ringSize}px,var(--glowyx-border-beam-width) * ${bold}));`,
  "position:absolute;inset:0;box-sizing:border-box;border-radius:var(--glowyx-border-beam-corners,inherit);padding:var(--glowyx-border-beam-width);",
  "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;",
  "mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
  `[data-border-beam-spill]{--glowyx-border-beam-size:var(--glowyx-border-beam-spill-size,${spillSize}px);`,
  "position:absolute;inset:0;border-radius:var(--glowyx-border-beam-corners,inherit);overflow:hidden;",
  "opacity:var(--glowyx-border-beam-spill-alpha,1)}",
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
    // Muted text keeps 4.5:1 under these, in both modes. build() dims them where they lie closer.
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

type Corner = [x: number, y: number];

/**
 * A computed radius, such as "20px", "50%" or "50% 30%", in pixels of a box this large, on the inner
 * side of borders `dx` and `dy` thick.
 */
function cornerOf(radius: string, w: number, h: number, dx: number, dy: number): Corner {
  const [x = "", y = x] = radius.split(" ");
  const pixels = (value: string, side: number, border: number) => {
    const number = Number.parseFloat(value) || 0;
    return Math.max(0, (value.endsWith("%") ? (number / 100) * side : number) - border);
  };
  return [pixels(x, w, dx), pixels(y, h, dy)];
}

/** Points along the middle of the ring, clockwise from the middle of the top left corner, with the distance to each. */
function trace(
  w: number,
  h: number,
  [tl, tr, br, bl]: readonly [Corner, Corner, Corner, Corner],
  width: number,
) {
  // CSS shrinks radii that don't fit, all by one factor.
  const fit = Math.min(
    1,
    w / (tl[0] + tr[0] || 1),
    w / (bl[0] + br[0] || 1),
    h / (tl[1] + bl[1] || 1),
    h / (tr[1] + br[1] || 1),
  );
  const m = width / 2;
  const inner = ([x, y]: Corner): Corner => [Math.max(0, x * fit - m), Math.max(0, y * fit - m)];
  const [a, b, c, d] = [inner(tl), inner(tr), inner(br), inner(bl)];
  const points: Corner[] = [];
  const arc = (cx: number, cy: number, [rx, ry]: Corner, from: number, to: number) => {
    // A point about every 9 px. A square corner is one point.
    const n = rx && ry ? Math.max(2, Math.ceil((Math.max(rx, ry) * (to - from)) / 90 / 6)) : 0;
    for (let i = 0; i <= n; i++) {
      const angle = ((from + (to - from) * (n ? i / n : 0)) * Math.PI) / 180;
      points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
    }
  };
  arc(m + a[0], m + a[1], a, 225, 270);
  arc(w - m - b[0], m + b[1], b, 270, 360);
  arc(w - m - c[0], h - m - c[1], c, 0, 90);
  arc(m + d[0], h - m - d[1], d, 90, 180);
  arc(m + a[0], m + a[1], a, 180, 225);

  let lap = 0;
  const at = points.map(([x, y], i) => {
    const before = points[i - 1];
    if (before) lap += Math.hypot(x - before[0], y - before[1]);
    return lap;
  });
  return { points, at, lap };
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
  const { rate, stopped } = useSpeed(speed, paused);
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();
  const moving = running && !reduced;

  const lights = useRef<Animation[]>([]);
  /** The part of the lap that is done, from 0 to 1. It outlives the animations. */
  const progress = useRef(0);
  const moves = useRef(false);
  const settle = useCallback(() => {
    // All in one task, so that they start in the same frame and stay one light.
    for (const light of lights.current) {
      if (moves.current) light.play();
      else light.pause();
    }
  }, []);
  // Before useAttach: what it builds reads this.
  useEffect(() => {
    moves.current = moving;
    settle();
  }, [moving, settle]);

  const attach = useCallback(
    (root: HTMLElement) => {
      // Without these the light rests where the CSS puts it.
      if (typeof root.animate !== "function" || typeof ResizeObserver !== "function") return;
      const { spill, ring } = lightsOf(long);
      const tail = [...spill, ...ring];
      let duration = 0;
      const set = (name: string, value: string) =>
        root.style.setProperty(`--glowyx-border-beam-${name}`, value);

      const clear = () => {
        const [first] = lights.current;
        // Asked before cancel, which takes the time away. A light that never moved has none.
        if (first) progress.current = ((Number(first.currentTime) || 0) % duration) / duration;
        for (const light of lights.current) light.cancel();
        lights.current = [];
      };

      const build = () => {
        const host = root.offsetParent;
        if (!host) return;
        const edge = getComputedStyle(host);
        // On the border itself, unless the host would cut the light off there.
        const clips = edge.overflowX !== "visible";
        root.style.inset = clips ? "0px" : edge.borderWidth.replace(/[\d.]+/g, "-$&");
        const [w, h] = [root.offsetWidth, root.offsetHeight];
        if (!w || !h) return;
        clear();

        const shape = getComputedStyle(root);
        // Inside the border, the radius is smaller by its width than the one the root inherits.
        const [t = 0, r = t, b = t, l = r] = clips
          ? edge.borderWidth.split(" ").map((side) => Number.parseFloat(side) || 0)
          : [];
        const [W, H] = [w + l + r, h + t + b];
        const corners = [
          cornerOf(shape.borderTopLeftRadius, W, H, l, t),
          cornerOf(shape.borderTopRightRadius, W, H, r, t),
          cornerOf(shape.borderBottomRightRadius, W, H, r, b),
          cornerOf(shape.borderBottomLeftRadius, W, H, l, b),
        ] as const;
        const all = (axis: 0 | 1) => corners.map((corner) => `${corner[axis]}px`).join(" ");
        set("corners", clips ? `${all(0)}/${all(1)}` : "");
        const { points, at, lap } = trace(w, h, corners, Math.min(thick, w / 2, h / 2));
        // No larger than the box is high, or a light on the top edge would light the bottom one too.
        const size = Math.min(Math.max(ringSize, bold * thick), w, h);
        // Half a light apart at most, or the tail falls into dots.
        const reach = Math.min(long, 0.4 * lap, ((ring.length - 1) * size) / 2);
        set("ring-size", `${size}px`);
        set("spill-size", `${Math.min(spillSize, reach)}px`);
        // A long light in a small box has its spill pushed together. Dimmed by as much, it puts no more
        // colour behind the text than in a large box.
        set("spill-alpha", `${Math.max(spillSize, reach) / Math.max(spillSize, long)}`);

        duration = (lap / (pace * rate)) * 1000;
        const keyframes = points.map(([x, y], i) => ({
          transform: `translate(${Number(x.toFixed(3))}px,${Number(y.toFixed(3))}px)`,
          offset: (at[i] as number) / lap,
        }));
        const pieces = root.querySelectorAll("[data-border-beam-light]");
        lights.current = tail.flatMap(({ t }, i) => {
          const light = pieces[i]?.animate(keyframes, {
            duration,
            iterations: Number.POSITIVE_INFINITY,
            // Its place in the tail is all in here, so every light has the same currentTime.
            delay: -(1 - (t * reach) / lap) * duration,
          });
          if (!light) return [];
          light.currentTime = progress.current * duration;
          return light;
        });
        settle();
      };

      build();
      // The host, not the root: build() changes the root's own box, and in a panel that opens the
      // browser would report that as a ResizeObserver loop.
      const host = root.offsetParent ?? root.parentElement;
      const observer = new ResizeObserver(build);
      if (host) observer.observe(host, { box: "border-box" });
      return () => {
        observer.disconnect();
        clear();
      };
    },
    [long, thick, rate, settle],
  );
  useAttach(ref, attach);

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
    style: {
      "--glowyx-border-beam-width": `${thick}px`,
      ...style,
    } as CSSProperties,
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
