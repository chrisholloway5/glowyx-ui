"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { type StateIconOwnProps, stateIconProps } from "../../lib/state-icon.js";

export interface CartFillIconOwnProps extends Omit<StateIconOwnProps, "on"> {
  /**
   * How many things are in the cart. Leave it undefined until you know: the cart is drawn empty, and
   * the boxes are simply there once the count is.
   */
  count?: number | undefined;
  /** From how many things on the cart is drawn full. Default `6`. */
  full?: number | undefined;
  /**
   * Shakes the cart each time this value changes, such as a count of what was refused. Not when the
   * page opens.
   */
  refusedKey?: unknown | undefined;
}

export type CartFillIconProps = CartFillIconOwnProps &
  Omit<ComponentPropsWithoutRef<"svg">, "children">;

/** The places of the boxes, in the order in which they are filled. */
const places = [
  { x: 8.5, y: 8.6, width: 4.25, height: 5 },
  { x: 13.5, y: 8.6, width: 4.25, height: 5 },
  { x: 10.9, y: 2.75, width: 4.5, height: 5 },
];

/** How many boxes are drawn: one for the first thing, three from `full` on. */
function boxesFor(count: number, full: number): number {
  if (!count) return 0;
  return count < full ? 1 + Math.floor(((count - 1) * 2) / (full - 1)) : places.length;
}

const above = { translate: "0px -6px", opacity: 0 };
const there = { translate: "0px 0px", opacity: 1 };
const falls = [above, { opacity: 1, offset: 0.1 }, there];
/** It gathers speed, and gives a little as it lands. */
const landing = "cubic-bezier(0.5,0,0.6,1.5)";

const bounces = [
  { translate: "0px 0px", easing: "ease-out" },
  { translate: "0px -1.5px", offset: 0.35, easing: "ease-in" },
  { translate: "0px 0px", offset: 0.65, easing: "ease-out" },
  { translate: "0px -0.5px", offset: 0.82, easing: "ease-in" },
  { translate: "0px 0px" },
];

const shakes = [0, -1.75, 1.5, -1, 0.5, 0].map((x) => ({ translate: `${x}px 0px` }));

/** A cart with up to three boxes. They come and go by CSS on the count. */
export const CartFillIcon = forwardRef<SVGSVGElement, CartFillIconProps>(function CartFillIcon(
  { count: given, full = 6, refusedKey, size, weight, label, className, ...props },
  ref,
) {
  // A count that isn't there yet is NaN, and half a kilogram is one thing in the cart.
  const count =
    typeof given !== "number" || Number.isNaN(given) ? undefined : Math.max(0, Math.ceil(given));
  const drawn = boxesFor(count ?? 0, full);
  const reducedMotion = useReducedMotion();

  const cart = useRef<SVGGElement>(null);
  const heap = useRef<SVGGElement>(null);
  const guest = useRef<SVGRectElement>(null);
  const last = useRef({ count, drawn, refusedKey });
  // What no CSS can know: a change that leaves as many boxes as before.
  useEffect(() => {
    const was = last.current;
    last.current = { count, drawn, refusedKey };
    if (reducedMotion) return;
    if (!Object.is(was.refusedKey, refusedKey)) {
      cart.current?.animate?.(shakes, { duration: 400, easing: "ease-in-out" });
    }
    if (was.count === undefined || count === undefined) return;
    if (was.count === count || was.drawn !== drawn) return;
    if (count < was.count) guest.current?.animate?.([there, above], 200);
    else if (drawn < places.length) {
      guest.current?.animate?.(falls, { duration: 300, easing: landing });
    } else heap.current?.animate?.(bounces, 400);
  }, [count, drawn, refusedKey, reducedMotion]);

  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: stateIconProps hides it, or names it by its label.
    <svg
      ref={ref}
      {...stateIconProps(
        "cart-fill-icon",
        { on: true, size, weight, label },
        // A box falls in from above the grid.
        cn("overflow-visible", className),
        props,
      )}
      data-on={undefined}
      data-level={
        count === undefined ? undefined : !drawn ? "empty" : drawn < places.length ? "some" : "full"
      }
      {...props}
    >
      <g ref={cart} data-slot="cart-fill-icon-cart" className="origin-center rtl:-scale-x-100">
        <path d="M1.75 3.5h1.5a1.5 1.5 0 0 1 1.47 1.2L6.6 14a2 2 0 0 0 1.96 1.6h9.2a2 2 0 0 0 1.94-1.5l1.7-6.6" />
        <g
          data-slot="cart-fill-icon-load"
          fill="currentColor"
          stroke="none"
          // Boxes that wait unseen above the cart would catch what is pressed there.
          className="pointer-events-none"
        >
          <circle cx="9.25" cy="20" r="1.5" />
          <circle cx="17.25" cy="20" r="1.5" />
          {/* New elements once the count is known: they have nothing to fall from. */}
          <g key={String(count === undefined)} ref={heap} data-slot="cart-fill-icon-heap">
            {places.map((place, index) => (
              <rect
                key={place.x}
                data-slot="cart-fill-icon-box"
                {...place}
                rx="1"
                className={
                  index < drawn
                    ? "[transition:translate_300ms_cubic-bezier(0.5,0,0.6,1.5),opacity_100ms]"
                    : "opacity-0 [translate:0px_-6px] [transition:translate_200ms_ease-in,opacity_200ms]"
                }
              />
            ))}
          </g>
          {/* It falls onto the last box and is one with it, or is lifted off it. */}
          <rect
            ref={guest}
            data-slot="cart-fill-icon-guest"
            {...places[Math.max(0, drawn - 1)]}
            rx="1"
            className="opacity-0"
          />
        </g>
      </g>
    </svg>
  );
});
