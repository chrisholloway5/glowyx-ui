"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type CSSProperties,
  forwardRef,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";

/** Milliseconds from the click until a burst is taken away: its .7 s of light, and a little more. */
const lifetime = 750;
/** Milliseconds between two bursts. A click on a label comes again at once, on its checkbox. */
const gap = 60;
/** How many bursts may be alive at once. With the longest `distance` it keeps to WCAG's flash limit. */
const most = 6;
/** Pixels past the furthest bead's centre: the halo reaches 7 there. */
const halo = 8;
/** What makes the root the thing people click, and not only a wrapper round it. */
const clickable = "a,button,input,label,summary,[role]";

// Each bead is a small core in a halo of its own colour. The halo ends in 1% of that colour, because
// Firefox can draw a grey edge towards plain transparent. Fading the layer, not each bead, costs less.
const styles = [
  "[data-click-burst-layer]{animation:glowyx-click-burst-fade 700ms linear both}",
  "[data-click-burst-bead]{position:absolute;left:var(--glowyx-click-burst-x);top:var(--glowyx-click-burst-y);",
  "width:var(--glowyx-click-burst-size);height:var(--glowyx-click-burst-size);",
  "margin:calc(var(--glowyx-click-burst-size) / -2);",
  "background:radial-gradient(closest-side,var(--glowyx-click-burst-color) 28%,",
  "color-mix(in oklab,var(--glowyx-click-burst-color) 30%,transparent) 42%,",
  "color-mix(in oklab,var(--glowyx-click-burst-color) 1%,transparent));",
  "animation:glowyx-click-burst-fly 700ms cubic-bezier(.16,.76,.3,1) both}",
  "@keyframes glowyx-click-burst-fly{",
  "from{transform:rotate(var(--glowyx-click-burst-angle)) translateX(var(--glowyx-click-burst-start)) scale(2.6,.55)}",
  "to{transform:rotate(var(--glowyx-click-burst-angle)) translateX(var(--glowyx-click-burst-reach)) scale(.8)}}",
  "@keyframes glowyx-click-burst-fade{0%{opacity:0}8%,55%{opacity:1}100%{opacity:0}}",
].join("");

export interface ClickBurstOwnProps {
  /** Colours of the light, any number. The first flies furthest, the last stays nearest. Default: the theme's cobalt, coral and sun glows. */
  colors?: readonly string[] | undefined;
  /** Beads of light in a burst, from 0 to 60. Default `18`. */
  count?: number | undefined;
  /** How far the furthest bead flies, in pixels, from 0 to 75. Default `56`. */
  distance?: number | undefined;
  /** Set `false` for clicks that shouldn't burst, such as an unlike. Default `true`. */
  enabled?: boolean | undefined;
}

export type ClickBurstProps = Omit<UseRenderComponentProps<"span">, "ref"> & ClickBurstOwnProps;

/** One burst, as it is drawn: every number is settled at the click. */
interface Burst {
  id: number;
  layer: CSSProperties;
  beads: CSSProperties[];
}

const random = (low: number, high: number) => low + Math.random() * (high - low);

/**
 * The next element out that can clip this one: a dialog, or a box that is placed from further out,
 * isn't clipped by what lies between. `null` for a fixed one, which only the window clips.
 */
function nextOut(el: Element): Element | null {
  const { position } = getComputedStyle(el);
  const placed = position === "absolute" || position === "fixed";
  return placed && el instanceof HTMLElement ? el.offsetParent : el.parentElement;
}

/**
 * The part of a square round (x, y) that can be seen, in the window's pixels, or `undefined` where
 * there is none. What sticks out would show nothing, and could give the page or a panel a scrollbar
 * while the burst lasts.
 */
function visibleBox(root: Element, x: number, y: number, reach: number) {
  const { body, documentElement } = root.ownerDocument;
  let left = Math.max(0, x - reach);
  let top = Math.max(0, y - reach);
  let right = Math.min(documentElement.clientWidth, x + reach);
  let bottom = Math.min(documentElement.clientHeight, y + reach);
  for (let el = nextOut(root); el && el !== body; el = nextOut(el)) {
    const { display, overflowX } = getComputedStyle(el);
    // Without a box of its own, or with one per line, it doesn't clip.
    if (overflowX === "visible" || display === "inline" || display === "contents") continue;
    // Its inner box: a border and a scrollbar are outside.
    const box = el.getBoundingClientRect();
    left = Math.max(left, box.left + el.clientLeft);
    top = Math.max(top, box.top + el.clientTop);
    right = Math.min(right, box.left + el.clientLeft + el.clientWidth);
    bottom = Math.min(bottom, box.top + el.clientTop + el.clientHeight);
  }
  if (right <= left || bottom <= top) return undefined;
  return { left, top, width: right - left, height: bottom - top };
}

/**
 * A small burst of light from the point people click, for moments worth marking: liked, saved,
 * added. Put it round one button, link or toggle. It never holds up the click, and Enter and Space
 * set it off too. For a button as wide as its parent, pass `className="flex"`.
 */
export const ClickBurst = forwardRef<HTMLElement, ClickBurstProps>(function ClickBurst(
  {
    colors,
    count = 18,
    distance = 56,
    enabled = true,
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const reducedMotion = useReducedMotion();
  const [bursts, setBursts] = useState<Burst[]>([]);
  // The bursts that are alive, by their timers: several clicks can come before the next render.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const last = useRef({ id: 0, at: Number.NEGATIVE_INFINITY });

  useEffect(() => {
    const alive = timers.current;
    return () => {
      for (const timer of alive) clearTimeout(timer);
      alive.clear();
      // For StrictMode, and for a page that is only put aside: nobody would take them away any more.
      setBursts([]);
    };
  }, []);

  const burst = (event: ReactMouseEvent<HTMLElement>) => {
    const root = event.currentTarget;
    const { target, timeStamp } = event;
    if (!enabled || reducedMotion) return;
    // A menu that is drawn elsewhere is still a React child, and its clicks come by here.
    if (!(target instanceof Element) || !root.contains(target)) return;
    // A busy Button keeps its focus, so the browser still sends its clicks.
    if (target.closest(':disabled,[aria-disabled="true"]')) return;
    if (target === root && !root.matches(clickable)) return;
    if (timeStamp - last.current.at < gap || timers.current.size >= most) return;

    let x = event.clientX;
    let y = event.clientY;
    if (event.detail === 0) {
      // From a key, a form or script: the event has no point of its own.
      const box = target.getBoundingClientRect();
      x = box.left + box.width / 2;
      y = box.top + box.height / 2;
    }
    const reach = within(distance, 0, 75, 56);
    const box = visibleBox(root, x, y, reach + halo);
    if (!box) return;

    const lights = colors?.length ? colors : [cobalt, coral, sun];
    const beads = Math.round(within(count, 0, 60, 18));
    const turn = random(0, 360);
    const outer = root.getBoundingClientRect();
    const id = last.current.id + 1;
    const next: Burst = {
      id,
      layer: {
        // Counted from inside the root's border, as `position: absolute` does.
        left: box.left - outer.left - root.clientLeft,
        top: box.top - outer.top - root.clientTop,
        width: box.width,
        height: box.height,
        "--glowyx-click-burst-x": `${x - box.left}px`,
        "--glowyx-click-burst-y": `${y - box.top}px`,
        // Nearer than the nearest reach, so that every bead flies outwards.
        "--glowyx-click-burst-start": `${Math.min(18, reach / 3.1)}px`,
      } as CSSProperties,
      beads: Array.from({ length: beads }, (_, i) => {
        const c = i % lights.length;
        const share = 1 - (0.52 * c) / Math.max(1, lights.length - 1);
        return {
          "--glowyx-click-burst-color": lights[c],
          "--glowyx-click-burst-reach": `${reach * share * random(0.78, 1)}px`,
          "--glowyx-click-burst-angle": `${turn + ((i + random(-0.4, 0.4)) * 360) / beads}deg`,
          "--glowyx-click-burst-size": `${random(11, 18)}px`,
        } as CSSProperties;
      }),
    };
    last.current = { id, at: timeStamp };
    setBursts((now) => [...now, next]);
    // Not animationend: where the click hides the button it never comes, and the burst would play
    // again when the button is back.
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setBursts((now) => now.filter((one) => one.id !== id));
    }, lifetime);
    timers.current.add(timer);
  };

  const own: Record<string, unknown> = {
    "data-glowyx-click-burst": "",
    // On the way down, so that a button that stops its click from bubbling bursts too.
    onClickCapture: burst,
    className: cn("glowyx relative inline-flex", className),
    style,
    children: (
      <>
        {children}
        {bursts.map(({ id, layer, beads }) => (
          <span
            key={id}
            aria-hidden="true"
            data-click-burst-layer=""
            className="glowyx pointer-events-none absolute z-10 overflow-clip motion-reduce:invisible forced-colors:invisible"
            style={layer}
          >
            {beads.map((bead, i) => (
              // Drawn once and never reordered.
              // biome-ignore lint/suspicious/noArrayIndexKey: a burst's beads never change
              <i key={i} data-click-burst-bead="" style={bead} />
            ))}
          </span>
        ))}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-click-burst", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: forwardedRef,
    // Own props last, so that a stray prop cannot take the bursts out.
    props: mergeProps<"span">(props, own),
  });
});
