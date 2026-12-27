"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, type ReactNode, useEffect, useMemo, useRef } from "react";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { useSectionPointer } from "../../hooks/use-section-pointer.js";
import { safeSeconds, within } from "../../lib/effect-numbers.js";
import { hash } from "../../lib/seeded-random.js";

const styles = [
  "[data-image-trail-print]{position:absolute;left:0;top:0;width:min(var(--glowyx-image-trail-size),40%)}",
  "[data-image-trail-print=moving]{opacity:0}",
  // The still ones are what a phone sees, and everybody before the pointer comes.
  "[data-image-trail-print=still]{transform:translate(-50%,-50%) rotate(var(--glowyx-image-trail-lean));transition:opacity .4s ease-out}",
  "[data-image-trail-layer][data-following] [data-image-trail-print=still]{opacity:0}",
  "[data-image-trail-print] img{display:block;width:100%;height:auto;max-width:none;",
  "border-radius:var(--glowyx-image-trail-radius,calc(var(--radius,1rem)*.75));box-shadow:0 0 0 1px color-mix(in oklab,var(--foreground) 14%,transparent),0 8px 24px -12px rgb(0 0 0/.45)}",
  "@media (prefers-reduced-motion:reduce){[data-image-trail-print=moving]{display:none}[data-image-trail-print=still]{transition:none}}",
  "@media print{[data-image-trail-print=moving]{display:none}}",
].join("");

/** Where the still ones lie, in percent of the section: round its edge, so that the words keep the middle. */
const places = [
  [13, 26],
  [88, 32],
  [83, 87],
  [17, 84],
  [60, 9],
  [94, 58],
  [6, 56],
  [38, 5],
] as const;

/** What stands in front of these is a press away: no picture comes up over them. */
const controls = ["a", "button", "input", "select", "textarea", "summary", "label", "[role=button]"]
  .map((control) => `${control}:hover`)
  .join();

/** At most so many come up over one place in a second. More would flash (WCAG 2.3.1). */
const flashes = 3;

export interface ImageTrailOwnProps {
  /** The pictures. Their `alt` is taken so that a gallery's list fits, and not read out: see `label`. */
  images?: readonly { src: string; alt?: string | undefined }[] | undefined;
  /** Small things to leave behind instead of pictures, such as cards. Nothing in them can be pressed. */
  items?: readonly ReactNode[] | undefined;
  /** How far the pointer goes from one to the next, in pixels, from 16 to 1000. Default `90`. */
  every?: number | undefined;
  /** The width of one, in pixels, from 24 to 600. Never more than 40% of the section's. Default `160`. */
  size?: number | undefined;
  /** How long one can be seen, in seconds, from 0.2 to 10. Default `0.9`. */
  life?: number | undefined;
  /** At most so many can be seen at once, from 1 to 24. Default `8`. */
  max?: number | undefined;
  /** How far one may lean to either side, in degrees, from 0 to 45. Default `6`. */
  turn?: number | undefined;
  /** In the order of the list, or mixed: always in the same way. Default `"in-turn"`. */
  order?: "in-turn" | "scattered" | undefined;
  /** How many lie still in the section while no pointer is in it, from 0 to 8. Default `3`. */
  rest?: number | undefined;
  /** For pictures that carry meaning: one sentence that says what they all show. */
  label?: string | undefined;
}

export type ImageTrailProps = Omit<UseRenderComponentProps<"div">, "ref"> & ImageTrailOwnProps;

/** A whole number between two ends. */
const whole = (value: number, low: number, high: number, fallback: number) =>
  Math.round(within(value, low, high, fallback));

/** The numbers from 0 up to `count`, mixed in the same way each time. */
function mixed(count: number): number[] {
  return Array.from({ length: count }, (_, i) => i).sort((a, b) => hash(a, 7) - hash(b, 7));
}

/**
 * A section in which pictures come up along the pointer's way and fade behind it. Its children lie above
 * them, and every press goes through.
 */
export const ImageTrail = forwardRef<HTMLElement, ImageTrailProps>(function ImageTrail(
  {
    images,
    items,
    every = 90,
    size = 160,
    life = 0.9,
    max = 8,
    turn = 6,
    order = "in-turn",
    rest = 3,
    label,
    render,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const layer = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const shown = items ?? images?.map(({ src }) => <Picture key={src} src={src} />) ?? [];
  const count = shown.length;
  const most = whole(max, 1, 24, 8);
  const lean = within(turn, 0, 45, 6);
  const wide = within(size, 24, 600, 160);
  // Each element keeps its picture, and by the time one has its turn again it has long faded. Few
  // pictures are repeated for that.
  const pool = count && count * Math.ceil(most / count);
  const sequence = useMemo(
    () => (order === "scattered" ? mixed(pool) : Array.from({ length: pool }, (_, i) => i)),
    [order, pool],
  );

  const trail = useRef({
    /** Where the last one was laid, or the pointer came in. */
    last: null as { x: number; y: number } | null,
    /** How many have been laid. */
    laid: 0,
    /** The next one's place in the sequence. */
    next: 0,
    recent: [] as { x: number; y: number; at: number }[],
    running: [] as Animation[],
  });
  useEffect(
    () => () => {
      for (const one of trail.current.running) one.cancel();
      trail.current.running = [];
    },
    [],
  );

  const lay = (x: number, y: number) => {
    const now = performance.now();
    const state = trail.current;
    const width = Math.min(wide, (layer.current?.offsetWidth ?? 0) * 0.4);
    state.recent = state.recent.filter(({ at }) => now - at < 1000);
    const near = state.recent.filter((one) => Math.hypot(one.x - x, one.y - y) < width);
    if (near.length >= flashes) return;

    const prints = layer.current?.querySelectorAll<HTMLElement>("[data-image-trail-print=moving]");
    if (!prints) return;
    for (let tried = 0; tried < sequence.length; tried++) {
      const print = prints[sequence[state.next % sequence.length] as number];
      state.next++;
      if (!print?.animate) continue;
      // An empty box is worse than the next picture.
      if ([...print.querySelectorAll("img")].some((img) => !img.complete || !img.naturalWidth))
        continue;
      const at = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) rotate(${(
        (hash(state.laid, 3) * 2 - 1) * lean
      ).toFixed(2)}deg)`;
      print.style.zIndex = String(++state.laid);
      const animation = print.animate(
        [
          { opacity: 0, transform: `${at} scale(.9)`, easing: "ease-out" },
          { opacity: 1, transform: `${at} scale(1)`, offset: 0.18 },
          { opacity: 1, transform: `${at} scale(1)`, offset: 0.55, easing: "ease-in" },
          { opacity: 0, transform: `${at} scale(.94)` },
        ],
        within(safeSeconds(life), 0.2, 10, 0.9) * 1000,
      );
      state.recent.push({ x, y, at: now });
      state.running.push(animation);
      // The oldest gives way to the newest.
      while (state.running.length > most) state.running.shift()?.cancel();
      return;
    }
  };

  useSectionPointer(
    layer,
    {
      onMove(x, y) {
        layer.current?.setAttribute("data-following", "");
        const state = trail.current;
        const step = within(every, 16, 1000, 90);
        let last = state.last ?? { x, y };
        const busy = layer.current?.parentElement?.querySelector(controls);
        let left = Math.hypot(x - last.x, y - last.y);
        // A quick hand is heard at a few points only: what lies between them is filled in.
        while (!busy && left >= step) {
          last = {
            x: last.x + ((x - last.x) * step) / left,
            y: last.y + ((y - last.y) * step) / left,
          };
          left -= step;
          // Those that the newest ones would push out at once are left out.
          if (left < step * most) lay(last.x, last.y);
        }
        state.last = busy ? { x, y } : last;
      },
      onLeave() {
        trail.current.last = null;
        layer.current?.removeAttribute("data-following");
      },
    },
    !reduced && count > 0,
  );

  const print = (kind: "moving" | "still", i: number, place?: readonly [number, number]) => (
    <div
      key={`${kind}-${i}`}
      data-image-trail-print={kind}
      // Out of the Tab order too. The word, because only it works in React 18 and 19 alike.
      {...({ inert: "inert" } as object)}
      style={
        place &&
        ({
          left: `${place[0]}%`,
          top: `${place[1]}%`,
          "--glowyx-image-trail-lean": `${((hash(i, 5) * 2 - 1) * lean).toFixed(2)}deg`,
        } as CSSProperties)
      }
    >
      {shown[i % count]}
    </div>
  );

  const own: Record<string, unknown> = {
    "data-glowyx-image-trail": "",
    className: cn("glowyx relative isolate overflow-hidden", className),
    style: {
      "--glowyx-image-trail-size": `${wide}px`,
      ...style,
    } as CSSProperties,
    children: (
      <>
        {count > 0 && (
          <div
            ref={layer}
            data-image-trail-layer=""
            // One sentence for all of them, or nothing: what is in a role="img" isn't read.
            {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
            className="glowyx pointer-events-none absolute inset-0 -z-10 select-none"
          >
            {places
              .slice(0, whole(rest, 0, places.length, 3))
              .map((at, i) => print("still", i, at))}
            {sequence.map((_, i) => print("moving", i))}
          </div>
        )}
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-image-trail", precedence: "default" }}>{styles}</style>
      </>
    ),
  };
  return useRender({ defaultTagName: "div", render, ref, props: mergeProps<"div">(props, own) });
});

/** The browser loads it when the section comes near, by itself. */
function Picture({ src }: { src: string }) {
  return <img loading="lazy" src={src} alt="" decoding="async" draggable={false} />;
}
