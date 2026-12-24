"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useCallback, useMemo, useRef } from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { type PointerFrame, usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt, coral, sun } from "../../lib/glow.js";
import { observeSize } from "../../lib/observe-size.js";

const glows = [cobalt, coral, sun];

/** How near the pointer has to come, in pixels. */
const REACH = 80;

// Physical sides: Left Right. The corners of the element's computed style, which is physical.
const root = "[data-glowyx-glow-border]";
const lights = "[data-glow-border-lights]";
const ring = "[data-glow-border-ring]";
const sheet = "[data-glow-border-sheet]";

// The ring's mask leaves only the line of a sheet of light that lies under it, so what the element is
// painted with shows through as before. Chrome before 120 knows the prefixed form alone.
const styles = [
  `${root}{container-type:size}`,
  `${lights}{position:absolute;inset:0;border-radius:inherit}`,
  // Out by most of its own width, so that the light falls round the element and not on its words.
  "[data-glow-border-halo]{--glowyx-glow-border-line:calc(var(--glowyx-glow-border-width) + 5px);",
  "position:absolute;inset:-5px;border-radius:inherit;filter:blur(7px);",
  "opacity:calc(var(--glowyx-glow-border-halo) * (1 + var(--glow-dark,0)))}",
  `${ring}{position:absolute;inset:0;box-sizing:border-box;overflow:hidden;border-radius:inherit;`,
  "padding:var(--glowyx-glow-border-line,var(--glowyx-glow-border-width));",
  "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;",
  "mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}",
  // A square that covers the element however it is turned. Squeezed to the element's proportions, or a
  // turning light would creep along the long sides and jump past the short ones.
  `${sheet}{--glowyx-glow-border-side:150cqmax;position:absolute;left:50%;top:50%;`,
  "width:var(--glowyx-glow-border-side);height:var(--glowyx-glow-border-side);",
  "margin:calc(var(--glowyx-glow-border-side) / -2);background:var(--glowyx-glow-border-paint);",
  "scale:min(1,tan(atan2(100cqw,100cqh))) min(1,tan(atan2(100cqh,100cqw)))}",
  "@media (prefers-reduced-motion:no-preference){",
  `${root}[data-motion=turn] ${sheet}{animation:glowyx-glow-border-turn var(--glowyx-glow-border-time) linear infinite}`,
  `${root}[data-motion=breathe] ${lights}{animation:glowyx-glow-border-breathe var(--glowyx-glow-border-time) ease-in-out infinite}`,
  `${root}[data-paused] ${sheet},${root}[data-paused] ${lights}{animation-play-state:paused}}`,
  "@keyframes glowyx-glow-border-turn{to{transform:rotate(360deg)}}",
  "@keyframes glowyx-glow-border-breathe{50%{opacity:.4}}",
].join("");

/** Seconds of one time round, and of one breath, at speed 1. */
const times = { turn: 9, breathe: 4 };

export interface GlowBorderOwnProps {
  /**
   * What the light does: rests (`"still"`), grows and fades slowly (`"breathe"`), goes round (`"turn"`)
   * or shines towards a pointer that comes near (`"pointer"`). Default `"still"`.
   */
  motion?: "still" | "breathe" | "turn" | "pointer" | undefined;
  /** Any number of colours, along the line. Default: the theme's cobalt, coral and sun glows. */
  colors?: readonly string[] | undefined;
  /** Thickness of the line, in pixels, from 1 to 8. Default `1.5`. */
  width?: number | undefined;
  /** How strong the light is that spills outside, from 0 to 1. Default `0.35`. */
  halo?: number | undefined;
  /** Speed multiplier for `breathe` and `turn`. `0` or less holds the light where it is. Default `1`. */
  speed?: number | undefined;
  /** Holds `breathe` and `turn` where they are. They go on from there. Default `false`. */
  paused?: boolean | undefined;
  /**
   * When it is lit: always, while the element is pointed at or has the keyboard's focus (`"hover"`), or
   * only with that focus (`"focus"`), in the element or on it. Default `"always"`.
   */
  showOn?: "always" | "hover" | "focus" | undefined;
  /** Lights it or puts it out by hand, whatever `showOn` says. */
  active?: boolean | undefined;
}

/** No children: Glow Border lies on the element it frames, and is hidden from assistive tech. */
export type GlowBorderProps = Omit<useRender.ComponentProps<"span">, "ref" | "children"> &
  GlowBorderOwnProps;

// By the parent, in CSS, so that it is lit before a script has run.
const byFocus = "opacity-0 [:focus-visible>&]:opacity-100 [:has(:focus-visible)>&]:opacity-100";
const shows = {
  always: "",
  focus: byFocus,
  hover: cn(byFocus, "[@media(hover:hover)]:[:hover>&]:opacity-100"),
};

/** All colours round the top, and a fainter blend of the outer two at the foot, where they meet. */
function paint(colors: readonly string[]): string {
  const last = colors.length - 1;
  const foot = `color-mix(in oklab, color-mix(in oklab, ${colors[0]}, ${colors[last]}) 35%, transparent)`;
  const stops = colors.map(
    (color, i) => `${color} ${last ? Math.round(20 + (60 * i) / last) : 50}%`,
  );
  return `conic-gradient(from 180deg, ${[foot, ...stops, foot].join(", ")})`;
}

/**
 * A line of coloured light all the way round an element: still, breathing, turning or following the
 * pointer. Put it last inside the element it frames, which needs `position: relative`.
 */
export const GlowBorder = forwardRef<HTMLElement, GlowBorderProps>(function GlowBorder(
  {
    motion = "still",
    colors,
    width = 1.5,
    halo = 0.35,
    speed,
    paused = false,
    showOn = "always",
    active,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const scope = useMotionScope();
  const { rate, stopped } = useSpeed(speed, paused || scope?.paused);
  const running = useRunning(ref, stopped);
  const spill = within(halo, 0, 1, 0.35);

  const follows = motion === "pointer";
  /** Only the light that follows has an element to follow with. */
  const followed = useMemo(
    () => ({
      get current() {
        return follows ? ref.current : null;
      },
    }),
    [follows],
  );
  /** Where the light looks, in degrees from the top and on past a whole turn, and the top it rests at. */
  const angle = useRef({ now: 0, top: 0 });
  usePointerFollow(
    followed,
    ({ x, y, presence, box }: PointerFrame) => {
      const at = angle.current;
      const to = (Math.atan2(x / box.width - 0.5, 0.5 - y / box.height) * 180) / Math.PI;
      // The short way: from just left of the foot to just right of it isn't once round.
      at.now += ((((to - at.now) % 360) + 540) % 360) - 180;
      if (presence > 0.98 || presence < 0.02) at.top = Math.round(at.now / 360) * 360;
      const turned = `rotate(${(at.top + (at.now - at.top) * presence).toFixed(2)}deg)`;
      for (const one of ref.current?.querySelectorAll<HTMLElement>(sheet) ?? []) {
        one.style.transform = presence ? turned : "";
      }
    },
    { reach: REACH },
  );

  const attach = useCallback((element: HTMLElement) => {
    const host = element.offsetParent ?? element.parentElement;
    if (!host) return undefined;
    return observeSize(host, () => {
      // On the element's own border, unless the element would cut the light off there.
      const edge = getComputedStyle(host);
      const clips = edge.overflowX !== "visible";
      element.style.inset = clips ? "" : edge.borderWidth.replace(/[\d.]+/g, "-$&");
      if (!clips) return;
      // Inside the border the corners are smaller by its width.
      const [t = "0px", r = t, b = t, l = r] = edge.borderWidth.split(" ");
      const corner = (radius: string, across: string, down: string) => {
        const [x = "0px", y = x] = radius.split(" ");
        return `max(0px, ${x} - ${across}) max(0px, ${y} - ${down})`;
      };
      element.style.borderTopLeftRadius = corner(edge.borderTopLeftRadius, l, t);
      element.style.borderTopRightRadius = corner(edge.borderTopRightRadius, r, t);
      element.style.borderBottomRightRadius = corner(edge.borderBottomRightRadius, r, b);
      element.style.borderBottomLeftRadius = corner(edge.borderBottomLeftRadius, l, b);
    });
  }, []);
  useAttach(ref, attach);

  const moves = motion === "turn" || motion === "breathe";
  const line = (
    <span data-glow-border-ring="">
      <span data-glow-border-sheet="" />
    </span>
  );

  const own: Record<string, unknown> = {
    "aria-hidden": "true",
    "data-glowyx-glow-border": "",
    "data-motion": motion,
    "data-paused": moves ? pausedValue(stopped, running) : undefined,
    className: cn(
      "glowyx pointer-events-none absolute inset-0 rounded-[inherit]",
      "transition-opacity duration-300 motion-reduce:transition-none forced-colors:hidden print:hidden",
      active === undefined ? shows[showOn] : !active && "opacity-0",
      className,
    ),
    style: {
      "--glowyx-glow-border-width": `${within(width, 1, 8, 1.5)}px`,
      "--glowyx-glow-border-halo": spill,
      "--glowyx-glow-border-paint": paint(colors?.length ? colors : glows),
      "--glowyx-glow-border-time": moves ? seconds(times[motion] / rate) : undefined,
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span data-glow-border-lights="">
          {spill > 0 && <span data-glow-border-halo="">{line}</span>}
          {line}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-glow-border", precedence: "default" }}>{styles}</style>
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
