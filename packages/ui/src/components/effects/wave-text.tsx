"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, Fragment, forwardRef, useRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { safeSeconds, seconds, within } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";
import { textCopies } from "../../lib/text-copies.js";
import { rightToLeft, type TextChildren, textOf, textPieces } from "../../lib/text-pieces.js";

const heights = { low: ".08em", high: ".22em" } as const;

/** With more letters than this the wave goes from word to word: hundreds of moving boxes stutter on a phone. */
const longest = 60;

/** Letters that are written from left to right, roughly: all but signs and digits. */
const leftToRight = /[A-Za-z\u00c0-\u058f\u0904-\u1fff\u2c00-\ufaff]/;

/**
 * Two characters of Japanese or Chinese between which no line may break: after an opening mark, before a
 * closing one or a small kana, and inside a word in Latin letters.
 */
const together =
  /^(?:[「『（［｛〈《【〔“‘].|.[、。，．・：；？！…ー々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ」』）］｝〉》】〕”’]|[!-~\u00a1-\u024f]{2})/;

const joined = (letters: readonly string[]) =>
  letters.reduce<string[]>((all, letter, i) => {
    if (together.test(`${letters[i - 1]?.[0] ?? ""}${letter}`)) all.push(`${all.pop()}${letter}`);
    else all.push(letter);
    return all;
  }, []);

const root = "[data-glowyx-wave-text]";
const piece = "[data-wave-text-piece]";

/**
 * A letter's part in the wave takes `share` percent of a cycle, and keyframes can't read that from a
 * variable. So each share has its own, once a page.
 */
const stylesOf = (share: number) => {
  const at = (...parts: number[]) => parts.map((part) => `${(share * part) / 100}%`).join();
  return [
    `@keyframes glowyx-wave-text-rise-${share}{${at(0, 100)},to{transform:none}${at(50)}{transform:translateY(calc(-1*var(--glowyx-wave-text-height)))}}`,
    // Cobalt turns to coral in a short step, because between the two lies a mauve.
    `@keyframes glowyx-wave-text-light-${share}{${at(0, 100)},to{color:inherit}${at(34, 66)}{color:var(--glowyx-wave-text-body)}${at(38, 62)}{color:var(--glowyx-wave-text-edge)}}`,
    `@media screen and (prefers-reduced-motion: no-preference){${piece}{animation:var(--glowyx-wave-text-duration) ease-in-out calc(var(--glowyx-wave-text-index)*var(--glowyx-wave-text-stagger)) var(--glowyx-wave-text-repeat);animation-name:var(--glowyx-wave-text-motion)}}`,
    `${root}[data-paused] ${piece}{animation-play-state:paused}`,
    `${root}[data-paused=asked] ${piece}{animation:none}`,
  ].join("");
};

export interface WaveTextOwnProps {
  /** The text: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /** What the wave does: letters `rise`, a crest of `light` passes over them, or `both`. Default `"both"`. */
  motion?: "rise" | "light" | "both" | undefined;
  /** How far letters rise. `"high"` is for large, playful headings. Default `"low"`. */
  height?: "low" | "high" | undefined;
  /** Two colours of the light: around the crest, and on it. Default: the theme's cobalt and coral, deepened to stay readable. */
  colors?: readonly string[] | undefined;
  /** Seconds per cycle: the wave passes, then rests. A bigger number is slower. Default `2.4`. */
  duration?: number | undefined;
  /** The share of a cycle in which nothing moves, from 0 to 0.95. Default `0.4`. */
  rest?: number | undefined;
  /** How many waves pass, from when the text is first seen. Default `"always"`. */
  repeat?: number | "always" | undefined;
  /** Lays the wave to rest until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
}

export type WaveTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  WaveTextOwnProps;

/** Muted text over which a soft wave passes, rests, and passes again. No line changes its height or its breaks. */
export const WaveText = forwardRef<HTMLElement, WaveTextProps>(function WaveText(
  {
    children,
    motion = "both",
    height = "low",
    colors,
    duration = 2.4,
    rest = 0.4,
    repeat = "always",
    paused = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const still = useStopped(paused);
  const stopped = still || safeSeconds(duration) === 0;
  const running = useRunning(ref, stopped);
  const [body, edge] = pickColors(colors, [deepen(cobalt, 90), deepen(coral, 68)]);

  const text = textOf(children);
  const { inline, parts } = textPieces(text);
  const words = parts.filter((part) => typeof part !== "string");
  const long = words.reduce((sum, { letters }) => sum + letters.length, 0) > longest;
  const rtl = rightToLeft.test(text);
  // Only boxes can rise. Where both directions meet they would stand in the wrong order, and a long
  // text without spaces would be a single one. There the letters stay where they are.
  const boxed = motion !== "light" && !(rtl && leftToRight.test(text)) && !(long && inline && !rtl);

  let count = 0;
  const pieces = parts.map((part, w) => {
    if (typeof part === "string") return part;
    const { letters } = part;
    const whole = long || rtl || letters.length < 2;
    const cut = whole ? [part.text] : boxed && inline ? joined(letters) : letters;
    const box = cn("glowyx [text-decoration:inherit]", boxed && "inline-block max-w-full indent-0");
    const drawn = cut.map((letter) => (
      <span
        key={count}
        data-wave-text-piece=""
        className={box}
        style={{ "--glowyx-wave-text-index": count++ } as CSSProperties}
      >
        {letter}
      </span>
    ));
    // A box of its own for each word, so that lines break between words only.
    const word = boxed && !inline && cut.length > 1;
    return word ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: words have no name but their place
      <span key={w} className={box}>
        {drawn}
      </span>
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: as above
      <Fragment key={w}>{drawn}</Fragment>
    );
  });

  /** How many pieces the wave is long. */
  const crest = long ? 3 : 5;
  const passes = 1 - within(rest, 0, 0.95, 0.4);
  const steps = count + crest - 1;
  const share = Math.max(1, Math.round((100 * passes * crest) / steps));
  const names = (["rise", "light"] as const)
    .filter((name) => motion === name || motion === "both")
    .map((name) => `glowyx-wave-text-${name}-${share}`);

  const own: Record<string, unknown> = {
    "data-glowyx-wave-text": "",
    "data-paused": pausedValue(stopped, running),
    className: cn("glowyx relative text-muted-foreground [text-decoration:inherit]", className),
    style: {
      "--glowyx-wave-text-body": body,
      "--glowyx-wave-text-edge": edge,
      "--glowyx-wave-text-height": heights[height] ?? heights.low,
      "--glowyx-wave-text-motion": names.join(),
      "--glowyx-wave-text-duration": seconds(duration),
      "--glowyx-wave-text-stagger": seconds((safeSeconds(duration) * passes) / steps),
      "--glowyx-wave-text-repeat":
        repeat === "always" ? "infinite" : Math.round(within(repeat, 0, 999, 1)),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* A new text begins at rest, instead of in the middle of the old one's wave. */}
        <Fragment key={text}>
          {textCopies({
            text,
            piece: "wave-text",
            ltr: boxed && !rtl,
            children: boxed && rtl ? <span dir="rtl">{pieces}</span> : pieces,
          })}
        </Fragment>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: `glowyx-wave-text-${share}`, precedence: "default" }}>
          {stylesOf(share)}
        </style>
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
