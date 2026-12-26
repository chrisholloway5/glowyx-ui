"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useRef } from "react";
import { usePointerFollow } from "../../hooks/use-pointer-follow.js";
import { useRender } from "../../hooks/use-render.js";
import { cardClasses } from "../../lib/card-classes.js";
import { within } from "../../lib/effect-numbers.js";
import { cobalt, coral, pickColors, sun } from "../../lib/glow.js";

const defaultColors = [cobalt, coral, sun] as const;

// At the same angle, a corner travels with the card's longer side times both sides together. Up to
// this product, that of a card of 340 by 220 px, a card turns all the way. A larger one turns less, so
// that its ends go no further and a small button there stays under the pointer.
const fullTurn = 340 * 560;

// Half as strong in dark mode, where both colours are far lighter than the card.
const edgeColour = (n: 2 | 3) =>
  `color-mix(in oklab,var(--glowyx-tilt-card-color-${n}) calc(100% - 50%*var(--glow-dark,0)),transparent)`;

// The light lies behind the words, and paper that lets a fifth of it through lies on the light. Only
// the outermost pixel is bare. So the default colours keep 4.5:1 for muted text in both modes, on
// `muted`, `secondary` and `accent` too.
// Paper that stopped a pixel short instead would have a layer's edge there, and Chromium draws the
// lit line in steps along it as the card turns.
const styles = [
  "[data-glowyx-tilt-card][data-tilting]{transform:perspective(900px)",
  " rotateX(var(--glowyx-tilt-card-x)) rotateY(var(--glowyx-tilt-card-y))}",
  "[data-tilt-card-shadow],[data-tilt-card-glare]{opacity:var(--glowyx-tilt-card-light,0)}",
  // A wide field that ends in a bright edge of two colours, at 78% while the pointer is in the middle.
  "[data-tilt-card-glare]{--glowyx-tilt-card-edge:calc(78% + var(--glowyx-tilt-card-slide,0%));",
  "background:linear-gradient(108deg,transparent calc(var(--glowyx-tilt-card-edge) - 32%),",
  "color-mix(in oklab,var(--glowyx-tilt-card-color-1) 70%,transparent) calc(var(--glowyx-tilt-card-edge) - 3px),",
  `${edgeColour(2)} calc(var(--glowyx-tilt-card-edge) - 2px),`,
  `${edgeColour(3)} calc(var(--glowyx-tilt-card-edge) - 1px),`,
  "transparent var(--glowyx-tilt-card-edge))}",
  "[data-tilt-card-paper]{background:inherit;background-clip:padding-box;opacity:.8}",
  // Without script and with reduced motion, nothing follows the pointer: the light fades in on hover.
  "[data-glowyx-tilt-card]:not([data-following]) :is([data-tilt-card-shadow],[data-tilt-card-glare])",
  "{transition:opacity .2s ease-out}",
  "@media (hover:hover){[data-glowyx-tilt-card]:not([data-following]):hover",
  " :is([data-tilt-card-shadow],[data-tilt-card-glare]){opacity:1}}",
  "@media print,(forced-colors:active){[data-tilt-card-shadow],[data-tilt-card-glare],",
  "[data-tilt-card-paper]{display:none}}",
  "@media print{[data-glowyx-tilt-card][data-tilting]{transform:none}}",
].join("");

export interface TiltCardOwnProps {
  /**
   * The furthest it turns, in degrees, from 0 to 20. A card larger than about 340 by 220 pixels turns
   * less, so that its ends move no further. Default `6`.
   */
  tilt?: number | undefined;
  /** Shows the light. Default `true`. */
  glare?: boolean | undefined;
  /** The light's body, then the two halves of its bright edge. Default: the theme's three glow colours. */
  colors?: readonly string[] | undefined;
}

export type TiltCardProps = Omit<UseRenderComponentProps<"div">, "ref"> & TiltCardOwnProps;

/**
 * A Card that turns towards the pointer while a blade of light slides through it. It holds Card's
 * parts, and needs a solid background. To make the whole card a link, use `render`.
 */
export const TiltCard = forwardRef<HTMLElement, TiltCardProps>(function TiltCard(
  { tilt = 6, glare = true, colors, render, className, style, children, ...props },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const [first, second, third] = pickColors(colors, defaultColors);

  usePointerFollow(
    ref,
    ({ x, y, presence, box }) => {
      const card = ref.current;
      if (!card) return;
      const set = (name: string, value: string) =>
        card.style.setProperty(`--glowyx-tilt-card-${name}`, value);
      /** Where the pointer is along one side of the card, from -1 to 1. */
      const along = (at: number, size: number) => within((at / (size || 1)) * 2 - 1, -1, 1, 0);
      const sx = along(x, box.width);
      const sy = along(y, box.height);
      const size = Math.max(box.width, box.height) * (box.width + box.height);
      const turn = within(tilt, 0, 20, 6) * Math.min(1, fullTurn / (size || 1)) * presence;
      // The side nearest the pointer rises, so the edge never slips out from under it.
      set("x", `${(sy * turn).toFixed(3)}deg`);
      set("y", `${(-sx * turn).toFixed(3)}deg`);
      set("slide", `${(-(sx + sy * 0.35) * 24).toFixed(2)}%`);
      set("light", within(presence, 0, 1, 0).toFixed(3));
      // Not `> 0`: on its way out the spring swings a little below 0, and the card must not lie flat
      // in the middle of that.
      card.toggleAttribute("data-tilting", presence !== 0);
      // At rest the blade is where the CSS has it, not where the pointer left it: reduced motion shows it there.
      if (presence === 0) card.style.removeProperty("--glowyx-tilt-card-slide");
    },
    {
      damping: 0.55,
      // The box at rest decides whether the pointer is here. So a dialog that lies over the card would
      // turn it too: what the pointer is on is then neither in the card nor around it.
      answer: ({ target }) => {
        const card = ref.current;
        const over =
          target instanceof Node &&
          card?.getRootNode() === target.getRootNode() &&
          !card.contains(target) &&
          !target.contains(card);
        return over ? "release" : "follow";
      },
    },
  );

  const own: Record<string, unknown> = {
    // It is a Card, so it has Card's mark in place of the effects' own.
    "data-slot": "card",
    "data-glowyx-tilt-card": "",
    className: cn(cardClasses, "relative isolate", className),
    style: {
      "--glowyx-tilt-card-color-1": first,
      "--glowyx-tilt-card-color-2": second,
      "--glowyx-tilt-card-color-3": third,
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span
          aria-hidden="true"
          data-tilt-card-shadow=""
          className="glowyx pointer-events-none absolute inset-0 -z-30 rounded-[inherit] shadow-[shadow:var(--glowyx-tilt-card-shadow,0_18px_36px_-18px_oklch(0_0_0/calc(0.3_+_0.7_*_var(--glow-dark,0))))]"
        />
        {glare && (
          <>
            <span
              aria-hidden="true"
              data-tilt-card-glare=""
              className="glowyx pointer-events-none absolute -inset-px -z-20 rounded-[inherit]"
            />
            <span
              aria-hidden="true"
              data-tilt-card-paper=""
              className="glowyx pointer-events-none absolute -inset-px -z-10 box-border rounded-[inherit] border border-transparent"
            />
          </>
        )}
        {children}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-tilt-card", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so nobody takes its pieces or its state away by accident.
    props: mergeProps<"div">(props, own),
  });
});
