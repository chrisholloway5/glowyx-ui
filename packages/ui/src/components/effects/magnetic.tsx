"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { type PointerRivals, usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useRender } from "../../hooks/use-render.js";
import { within } from "../../lib/effect-numbers.js";
import { coral } from "../../lib/glow.js";

/** Every Magnetic on the page. There is one light, so only the nearest leans. */
const magnets: PointerRivals = new Map();

/** A button that can't be pressed doesn't ask to be. */
const idle = ":disabled,[data-disabled],[aria-disabled=true]";

const styles = [
  // The light goes further than the button, so it shows on the pointer's side. It is a shadow, because
  // a browser never paints one inside its own box: words without a background stay readable.
  "[data-magnetic-light]{box-shadow:var(--glowyx-magnetic-light-x,0) var(--glowyx-magnetic-light-y,0) 18px -4px var(--glowyx-magnetic-color);opacity:var(--glowyx-magnetic-light,0)}",
  "[data-magnetic-light],[data-magnetic-pull]{transform:translate3d(var(--glowyx-magnetic-x,0),var(--glowyx-magnetic-y,0),0)}",
  // Nothing follows the pointer without script or under reduced motion: the light comes up on hover.
  "[data-glowyx-magnetic]:not([data-following]) [data-magnetic-light]{transition:opacity .2s ease-out}",
  "@media (hover:hover){[data-glowyx-magnetic]:not([data-following]):hover [data-magnetic-light]{opacity:.8}}",
  // Also for one that a press has just disabled, under a pointer that hasn't moved since. After the
  // hover rule and as specific as it is, so that it wins.
  `[data-glowyx-magnetic][data-glowyx-magnetic]:has(${idle}) [data-magnetic-light]{opacity:0;transition:opacity .2s ease-out}`,
  "@media print,(forced-colors:active){[data-magnetic-light]{display:none}}",
  "@media print{[data-magnetic-pull]{transform:none}}",
].join("");

/**
 * How far to move along one axis, in px. Never further than the pointer is off centre, so it stays
 * under a moving pointer.
 */
function lean(at: number, size: number, reach: number, distance: number, presence: number): number {
  const off = at - size / 2;
  const pull = Math.max(-1, Math.min(1, off / (size / 2 + reach || 1))) * distance * presence;
  return Math.max(-Math.abs(off), Math.min(Math.abs(off), pull));
}

export interface MagneticOwnProps {
  /** The furthest it moves, in pixels, from 0 to 64. Default `8`. */
  distance?: number | undefined;
  /** How far outside its edge the pull begins, in pixels, from 0 to 400. Default `32`. */
  reach?: number | undefined;
  /** Colour of the light around it. `"transparent"` turns it off. Default: the theme's coral glow. */
  color?: string | undefined;
}

export type MagneticProps = Omit<UseRenderComponentProps<"span">, "ref"> & MagneticOwnProps;

/**
 * Makes the one button or link inside it lean towards the pointer, with a little light escaping on
 * that side. It stays put on touch and under reduced motion.
 */
export const Magnetic = forwardRef<HTMLElement, MagneticProps>(function Magnetic(
  { distance = 8, reach = 32, color = coral, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const far = within(distance, 0, 64, 8);
  const near = within(reach, 0, 400, 32);

  usePointerFollow(
    ref,
    ({ x, y, presence, box }) => {
      const set = (name: string, value: string) =>
        ref.current?.style.setProperty(`--glowyx-magnetic-${name}`, value);
      // The button springs past its place and back. Its light goes no further than where it rests, or
      // it would fall on words that are far enough away.
      const held = Math.min(1, presence);
      const along = (axis: "x" | "y", at: number, size: number) => {
        const moved = lean(at, size, near, far, presence);
        set(axis, `${moved.toFixed(2)}px`);
        set(`light-${axis}`, `${(lean(at, size, near, far, held) * 1.75 - moved).toFixed(2)}px`);
      };
      along("x", x, box.width);
      along("y", y, box.height);
      set("light", Math.max(0, held * 0.8).toFixed(3));
    },
    {
      reach: near,
      damping: 0.45,
      rivals: magnets,
      answer: () => (ref.current?.querySelector(idle) ? "release" : "follow"),
    },
  );

  const own: Record<string, unknown> = {
    "data-glowyx-magnetic": "",
    // As high as what is in it, also in a row with something taller, so that the light fits it. Its
    // width is free: a column stretches it, and the grid inside stretches the button with it.
    className: cn("glowyx relative isolate inline-flex h-fit", className),
    style: { "--glowyx-magnetic-color": color, ...style } as CSSProperties,
    children: (
      <>
        <span
          data-magnetic-light=""
          aria-hidden="true"
          className="glowyx pointer-events-none absolute inset-0 -z-10 rounded-(--glowyx-magnetic-radius,calc(var(--radius,1rem)*4))"
        />
        <span data-magnetic-pull="" className="glowyx grid min-w-0 flex-auto">
          {children}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-magnetic", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  // The root never moves: it is the box that is measured, so the lean can't chase itself.
  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
