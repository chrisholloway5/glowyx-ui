"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, forwardRef, useEffect, useMemo, useRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";
import {
  orderOf,
  type PieceOrder,
  placeOfSpace,
  type TextChildren,
  textOf,
  textPieces,
} from "../../lib/text-pieces.js";

const defaultColors = [coral, deepen(cobalt, 90)];

/** Seconds from the first piece's start to the last one's, however long the text is. */
const maxSpread = 0.5;
const defaultStagger = { letter: 0.03, word: 0.08 } as const;

const wait =
  "calc(var(--glowyx-split-text-delay) + var(--glowyx-split-text-hold, 0s) + var(--glowyx-split-text-index) * var(--glowyx-split-text-stagger))";
const pieces = ":is([data-split-text-word],[data-split-text-letter],[data-split-text-gap])";

// Keyframes without an end: a piece that has arrived is plain text, and nothing holds it. Letters stay
// inline and only their word moves, which keeps the kerning. At opacity 0 browsers wouldn't count
// the headline as painted until it has finished. On paper and with reduced motion the text is simply there.
const styles = [
  // Hands the line of a link around it on to the words, which are boxes that no line reaches into. In
  // the base layer, so that a class such as underline wins with Tailwind and without it. A root that
  // brings a line of its own, as a link does, keeps it. React 19 can put this in front of the app's
  // CSS, where naming base alone would make it the lowest layer: the app's colours in it would lose to
  // ours in theme. So the order comes first, as Tailwind and the usual resets have it.
  "@layer reset,theme,base;",
  "@layer base{[data-glowyx-split-text]:not(:any-link,del,ins,s,u){text-decoration:inherit}}",
  "@keyframes glowyx-split-text-rise{from{transform:translateY(.4em)}}",
  // Coral turns to cobalt in one short step, because between the two lies a mauve.
  "@keyframes glowyx-split-text-cool{from{opacity:.003;color:var(--glowyx-split-text-edge)}22%{opacity:1;color:var(--glowyx-split-text-edge)}25%{color:var(--glowyx-split-text-body)}45%{color:var(--glowyx-split-text-body)}}",
  "@keyframes glowyx-split-text-gap{from{opacity:.003}}",
  "@media screen and (prefers-reduced-motion: no-preference){",
  `[data-glowyx-split-text] [data-split-text-word]{animation:glowyx-split-text-rise calc(var(--glowyx-split-text-duration) * .8) cubic-bezier(.2,.7,.2,1) ${wait} backwards}`,
  `[data-glowyx-split-text] [data-split-text-letter]{animation:glowyx-split-text-cool var(--glowyx-split-text-duration) linear ${wait} backwards}`,
  `[data-glowyx-split-text] [data-split-text-gap]{animation:glowyx-split-text-gap calc(var(--glowyx-split-text-duration) * .22) linear ${wait} backwards}`,
  // Time for an ordinary scroll to bring the text in.
  "[data-glowyx-split-text][data-reveal=playing]{--glowyx-split-text-hold:.15s}",
  "[data-glowyx-split-text][data-reveal=armed] [data-split-text-copy]{visibility:hidden}",
  `[data-glowyx-split-text][data-reveal=armed] ${pieces}{animation:none}`,
  `[data-glowyx-split-text][data-reveal=done] ${pieces}{animation:none}}`,
].join("");

export interface SplitTextOwnProps {
  /** The text to reveal: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** What lights up one after another. Default `"letter"`. */
  by?: "letter" | "word" | undefined;
  /** Which of them come first: those at the start, in the middle, at the end or at both ends, or in a scattered order. Default `"start"`. */
  order?: PieceOrder | undefined;
  /** The light at the leading edge, then the light it cools through on its way to the text colour. Default: the theme's coral glow, then its cobalt one, slightly deepened. */
  colors?: readonly string[] | undefined;
  /** Seconds each letter or word takes to cool to the text colour. Default `0.8`. */
  duration?: number | undefined;
  /** Seconds between one letter or word and the next. Default: `0.03` for letters and `0.08` for words, less in long text so the last one starts within half a second. */
  stagger?: number | undefined;
  /** Seconds to wait before the first one. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type SplitTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  SplitTextOwnProps;

/** A piece's place in the order, for the delay its animation works out. */
const place = (index: number) => ({ "--glowyx-split-text-index": index }) as CSSProperties;

/**
 * Text that arrives as light, letter by letter, and cools into its own colour. It plays once, when it
 * is first seen. Give it a new `key` to play it again.
 */
export const SplitText = forwardRef<HTMLElement, SplitTextProps>(function SplitText(
  {
    children,
    by = "letter",
    order = "start",
    colors,
    duration = 0.8,
    stagger,
    delay = 0,
    replay,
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
  // A text that arrives late plays. One that changes after that is simply there.
  const [state, settle] = useReveal(ref, { replay, subject: text ? 1 : 0 });

  const [edge, body] = pickColors(colors, defaultColors);

  let count = 0;
  const words = parts.map((part) => {
    // A space shows only where it is underlined, as in a link.
    if (typeof part === "string") return { first: count, gap: part };
    const letters = by === "letter" ? part.letters : [part.text];
    const first = count;
    count += letters.length;
    return { first, letters };
  });
  const places = useMemo(() => orderOf(count, order), [count, order]);
  const last = Math.max(0, ...places);
  const step = stagger ?? Math.min(defaultStagger[by], maxSpread / Math.max(last, 1));

  // A text that got shorter can end on a letter that has arrived already: no event comes from it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: text and by say when to look again
  useEffect(() => {
    const letters = ref.current?.querySelectorAll("[data-split-text-letter]");
    if (letters?.[places.indexOf(last)]?.getAnimations?.().length === 0) settle();
  }, [text, by, places, last, settle]);

  const own: Record<string, unknown> = {
    "data-glowyx-split-text": "",
    "data-reveal": state === "auto" ? undefined : state,
    className: cn("glowyx relative", className),
    style: {
      "--glowyx-split-text-edge": edge,
      "--glowyx-split-text-body": body,
      "--glowyx-split-text-duration": seconds(duration),
      "--glowyx-split-text-stagger": seconds(step),
      "--glowyx-split-text-delay": seconds(delay),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* Read by assistive tech. Selecting takes the copy below, so nobody copies the text twice. */}
        <span className="glowyx sr-only select-none">{text}</span>
        <span
          data-split-text-copy=""
          aria-hidden="true"
          // Without it, a right-to-left page would lay the words of an English headline out backwards.
          dir={inline ? undefined : "ltr"}
          className="glowyx [text-decoration:inherit]"
        >
          {words.map(({ first, gap, letters }, w) =>
            letters ? (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a letter on its way stays the same element when the text around it changes
                key={w}
                data-split-text-word=""
                // It rises with the first of its letters.
                style={place(Math.min(...places.slice(first, first + letters.length)))}
                className={cn(
                  "glowyx [text-decoration:inherit]",
                  !inline && "inline-block max-w-full indent-0",
                )}
              >
                {letters.map((letter, l) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: as above
                    key={l}
                    data-split-text-letter=""
                    style={place(places[first + l] ?? 0)}
                    onAnimationEnd={places[first + l] === last ? settle : undefined}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: as above
              <span key={w} data-split-text-gap="" style={place(placeOfSpace(places, first))}>
                {gap}
              </span>
            ),
          )}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-split-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    // Ours last: nobody can replace the copies or a state by accident.
    props: mergeProps<"span">(props, own),
  });
});
