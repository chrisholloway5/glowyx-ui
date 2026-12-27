"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useEffect, useMemo, useRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds, within } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";
import {
  orderOf,
  type PieceOrder,
  placeOfSpace,
  type TextChildren,
  textOf,
  textPieces,
} from "../../lib/text-pieces.js";

/** Seconds from the first word's start to the last one's, however long the text is. */
const maxSpread = 0.5;
const defaultStagger = 0.08;

// The keyframes have a start and no end, so that a sharp word is plain text again: a filter that
// stayed would cost, and could blur the word on some screens. "hold" is a moment more for a text that
// is scrolled to, and .003 rather than 0 because Chromium doesn't count a text it can't see as painted.
const styles = [
  "@keyframes glowyx-blur-text-focus{from{opacity:.003;",
  "filter:blur(calc(var(--glowyx-blur-text-softness) * 1em));",
  "color:color-mix(in oklab,currentColor 4%,transparent);",
  "text-shadow:calc(var(--glowyx-blur-text-softness) * -3em) 0 var(--glowyx-blur-text-left),",
  "calc(var(--glowyx-blur-text-softness) * 3em) 0 var(--glowyx-blur-text-right)}35%{opacity:1}}",
  "@keyframes glowyx-blur-text-gap{from{opacity:.003}}",
  "@media screen and (prefers-reduced-motion: no-preference){",
  "[data-glowyx-blur-text] [data-blur-text-word]{animation:glowyx-blur-text-focus ",
  "var(--glowyx-blur-text-duration) cubic-bezier(.3,.4,.2,1) calc(var(--glowyx-blur-text-delay) + ",
  "var(--glowyx-blur-text-hold, 0s) + var(--glowyx-blur-text-index) * var(--glowyx-blur-text-stagger)) backwards}",
  "[data-glowyx-blur-text] [data-blur-text-gap]{animation:glowyx-blur-text-gap ",
  "calc(var(--glowyx-blur-text-duration) * .35) linear calc(var(--glowyx-blur-text-delay) + ",
  "var(--glowyx-blur-text-hold, 0s) + var(--glowyx-blur-text-index) * var(--glowyx-blur-text-stagger)) backwards}",
  "[data-glowyx-blur-text][data-reveal=playing]{--glowyx-blur-text-hold:.15s}",
  "[data-glowyx-blur-text][data-reveal=armed] [data-blur-text-copy]{visibility:hidden}",
  "[data-glowyx-blur-text][data-reveal=armed] :is([data-blur-text-word],[data-blur-text-gap]){animation:none}",
  "[data-glowyx-blur-text][data-reveal=done] :is([data-blur-text-word],[data-blur-text-gap]){animation:none}}",
].join("");

export interface BlurTextOwnProps {
  /** The text to reveal: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** Which words come first: those at the start, in the middle, at the end or at both ends, or in a scattered order. Default `"start"`. */
  order?: PieceOrder | undefined;
  /** The colours the light splits into while it is out of focus: left, then right. Default: the theme's coral glow and its cobalt one, slightly deepened. */
  colors?: readonly string[] | undefined;
  /** How far out of focus a word starts, as a share of the font size, from 0 to 0.5. Default `0.1`. */
  softness?: number | undefined;
  /** Seconds each word takes to come into focus. Default `0.8`. */
  duration?: number | undefined;
  /** Seconds between one word and the next. `0` brings the whole text into focus at once. Default `0.08`, less in long text so the last word starts within half a second. */
  stagger?: number | undefined;
  /** Seconds to wait before the first word. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type BlurTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  BlurTextOwnProps;

/**
 * Text that comes into focus word by word, as its colours of light draw together. It plays once, when
 * it is first seen. Put it inside the heading, or make it the heading with `render={<h1 />}`.
 */
export const BlurText = forwardRef<HTMLElement, BlurTextProps>(function BlurText(
  {
    children,
    order = "start",
    colors,
    softness = 0.1,
    duration = 0.8,
    stagger,
    delay = 0,
    replay = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const text = textOf(children);
  const { inline, parts } = useMemo(() => textPieces(text), [text]);
  const [left, right] = pickColors(colors, [coral, deepen(cobalt, 90)]);

  let count = 0;
  const pieces = parts.map((part) =>
    typeof part === "string" ? { index: count, gap: part } : { index: count++, text: part.text },
  );
  const places = useMemo(() => orderOf(count, order), [count, order]);
  const last = Math.max(0, ...places);
  // Whether there is a text: one that arrives late plays, and a changed one appears at once.
  const [state, settle] = useReveal(ref, { replay, subject: text ? 1 : 0 });

  // A text that got shorter can end on a word that has arrived: no event will come from it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text is what to look after
  useEffect(() => {
    const words = ref.current?.querySelectorAll("[data-blur-text-word]");
    if (words?.[places.indexOf(last)]?.getAnimations?.().length === 0) settle();
  }, [text, places, last, settle]);

  const step = stagger ?? Math.min(defaultStagger, maxSpread / Math.max(last, 1));

  const own: Record<string, unknown> = {
    "data-glowyx-blur-text": "",
    "data-reveal": state === "auto" ? undefined : state,
    // glowyx isn't a utility: it marks the element as ours, as data-slot marks a part.
    className: cn("glowyx relative [text-decoration:inherit]", className),
    style: {
      "--glowyx-blur-text-left": left,
      "--glowyx-blur-text-right": right,
      "--glowyx-blur-text-softness": within(softness, 0, 0.5, 0.1),
      "--glowyx-blur-text-duration": seconds(duration),
      "--glowyx-blur-text-stagger": seconds(step),
      "--glowyx-blur-text-delay": seconds(delay),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* Assistive tech reads this copy, and people see and select the other. */}
        <span className="glowyx sr-only select-none">{text}</span>
        <span
          data-blur-text-copy=""
          aria-hidden="true"
          // Without it, the words of an English line come out reversed on a right-to-left page.
          dir={inline ? undefined : "ltr"}
          className="glowyx [text-decoration:inherit]"
        >
          {pieces.map((piece, i) => {
            const at =
              piece.text === undefined
                ? placeOfSpace(places, piece.index)
                : (places[piece.index] ?? 0);
            const place = { "--glowyx-blur-text-index": at } as CSSProperties;
            return piece.text === undefined ? (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a word on its way carries on when the text changes
                key={i}
                data-blur-text-gap=""
                style={place}
              >
                {piece.gap}
              </span>
            ) : (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a word on its way carries on when the text changes
                key={i}
                data-blur-text-word=""
                className={cn(
                  "glowyx [text-decoration:inherit]",
                  !inline && "inline-block max-w-full indent-0",
                )}
                style={place}
                onAnimationEnd={at === last ? settle : undefined}
              >
                {piece.text}
              </span>
            );
          })}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-blur-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Own props last, so nothing can take the place of the two copies.
    props: mergeProps<"span">(props, own),
  });
});
