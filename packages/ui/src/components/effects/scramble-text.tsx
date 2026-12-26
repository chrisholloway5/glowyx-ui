"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  type CSSProperties,
  Fragment,
  forwardRef,
  useMemo,
  useRef,
} from "react";
import { useRender } from "../../hooks/use-render.js";
import { useReveal } from "../../hooks/use-reveal.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";
import { cutInOrder, type TextChildren, textOf } from "../../lib/text-pieces.js";

// Signs and not letters, so the noise never spells anything.
const wide = "+×−";
const narrow = "·:";
const isNarrow = /^[ijlftrIJ1.,:;'’!|()[\]]$/;

// Scripts whose lines break inside a word: kana, Han, Hangul and full-width forms, letter by letter.
const unspaced = "\\u3001-\\u9fff\\uac00-\\ud7a3\\uff01-\\uff9f";
// These, and Thai, Lao, Burmese and Khmer, where only the browser knows the words.
const hasUnspaced = new RegExp(
  `[\\u0e00-\\u0eff\\u1000-\\u109f\\u1780-\\u17ff\\u1950-\\u1aaf\\uaa00-\\uaadf${unspaced}]`,
);

/**
 * The last character of one letter and the first of the next, where Firefox breaks a line of plain text.
 * It doesn't between letters that carry a positioned mark, so it needs a <wbr> there.
 */
const mayBreak = new RegExp(
  "^(?![\\s([{“”‘’\"'$€£¥￥+「『（【〔《〈［｛｢]" +
    "|.[!%),.:;?\\]}“”‘’\"'/…‥–‐\\-、。，．！？：；」』）】〕》〉］｝〜・ー々ゝゞヽヾヵヶ％｡｣､･ｧ-ｰぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ])" +
    `(?:.[${unspaced}]|[${unspaced}].|[-‐–—?/][A-Za-z\\u00c0-\\u052f\\u1e00-\\u1fff])$`,
);

/** WebKit needs it here as well: it breaks after a hyphen by itself only before the letters of Latin-1. */
const afterHyphen = /^(?:-[\u0100-\u1fff]|‐.)$/;

/** A letter that runs left to right. Digits, signs and « » have no direction of their own. */
// eslint-disable-next-line -- the marks stand for themselves
const leftToRight = /[A-Za-z\u00c0-\u0589\u0900-\u1fff\u3040-\ud7ff]/;

/** The same number for the same place, on the server and in every browser. */
function scatter(i: number, k: number): number {
  let x = Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263);
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (x ^ (x >>> 16)) >>> 0;
}

/** What letter `i`'s place shows before the letter: one still mark, then three that flicker. */
function marks(letter: string, i: number, characters: string | undefined): string[] {
  // Each sign once: a mark that followed itself would look like a longer one.
  const from = [...new Set(characters || (isNarrow.test(letter) ? narrow : wide))];
  // A piece that is a whole word gets a mark for every other letter, its accents counted as letters.
  const length = Math.ceil(Array.from(letter).length / 2);
  return [0, 1, 2, 3].map((row) =>
    Array.from({ length }, (_, j) => from[(scatter(i + j, 0) + row) % from.length]).join(""),
  );
}

interface Cell {
  letter: string;
  /**
   * Unset in a run that may wrap, where one strip of marks would lie across its lines as a single row,
   * and in a text of both directions, where the strip would stretch from its word to the next turn.
   */
  still?: string | undefined;
  noise?: string | undefined;
  /** It has a row of marks, not one. */
  word?: boolean | undefined;
  /** A line may break before it. */
  breaks: boolean;
  /** And WebKit has to be told so. */
  hyphen: boolean;
  /** Seconds, so that the front is ragged. */
  jitter: number;
}

/** The visible copy: a cell for each letter, and the spaces between them as they are. */
function cellsOf(text: string, characters: string | undefined) {
  const { ltr, pieces } = cutInOrder(text);
  const mixed = !ltr && leftToRight.test(text);
  let count = 0;
  const parts = pieces.map((letter, k): string | Cell => {
    if (!letter.trim()) return letter;
    const i = count++;
    const pair = (pieces[k - 1] ?? "").slice(-1) + letter.charAt(0);
    const cell = {
      letter,
      breaks: mayBreak.test(pair),
      // Not after a hyphen that begins its word.
      hyphen: afterHyphen.test(pair) && !!pieces[k - 2]?.trim(),
      jitter: (scatter(i, 9) % 160) / 1000,
    };
    if (mixed || letter.length > (hasUnspaced.test(letter) ? 2 : 24)) return cell;
    const [still, ...noise] = marks(letter, i, characters);
    return { ...cell, still, noise: noise.join("\n"), word: letter.length > 2 };
  });
  return { dir: ltr ? "ltr" : mixed ? undefined : "rtl", parts, count };
}

const waits = "color:color-mix(in srgb,currentColor .2%,transparent)";

const lightColor = "var(--glowyx-scramble-text-light)";
const frontColor = "var(--glowyx-scramble-text-front)";
const ink = `glowyx-scramble-text-ink min(.6s,max(.24s,20 * var(--glowyx-scramble-text-stagger))) ease-out calc(var(--glowyx-scramble-text-at) + var(--glowyx-scramble-text-duration) - .1ms) backwards`;

/** A row of − or + behind a run, `at` so far in. A background follows the run from line to line. */
const row = (colour: string, at: number, plus: boolean) => {
  const bars = (thick: number, x: number, size: string) =>
    `linear-gradient(90deg,${colour} ${thick}em,transparent 0) ${x}em 50%/.7em ${size}em repeat-x`;
  return `background:${plus ? `${bars(0.07, at + 0.185, ".44")},` : ""}${bars(0.44, at, ".07")}`;
};
const stillRow = row(`color-mix(in srgb,${lightColor} 45%,transparent)`, 0, true);

/** All its timing is here, so it plays from first paint, before the script or without it. */
const styles = [
  // The first frame hides the letter by its colour: with opacity it wouldn't count as painted.
  `@keyframes glowyx-scramble-text-ink{0%{${waits};animation-timing-function:step-end}.01%{color:${lightColor}}}`,
  `@keyframes glowyx-scramble-text-run{0%{${stillRow}}.01%{${row(frontColor, 0.35, false)}}33.3%{${row(frontColor, 0.1, true)}}66.7%{${row(frontColor, 0.5, false)}}}`,
  "@keyframes glowyx-scramble-text-still{from,to{visibility:visible;opacity:.45}}",
  "@keyframes glowyx-scramble-text-lit{from,to{visibility:visible}}",
  "@keyframes glowyx-scramble-text-noise{from{transform:translateY(0)}to{transform:translateY(-100%)}}",
  "[data-glowyx-scramble-text] [data-scramble-text-cell]{position:relative}",
  // The other engines break these lines by themselves, and by the page's own word-break and white-space.
  "@supports not (-moz-appearance:none){[data-glowyx-scramble-text] wbr{display:none}}",
  // Only WebKit knows this property, and only there does a word like Социально-экономический stay in one piece.
  "@supports (hanging-punctuation:first){[data-glowyx-scramble-text] [data-scramble-text-hyphen]{display:inline}}",
  "[data-glowyx-scramble-text] [data-scramble-text-noise],[data-glowyx-scramble-text] [data-scramble-text-cell]::after{position:absolute;left:0;right:0;display:flex;justify-content:center;top:50%;height:1.2em;margin-top:-.6em;overflow-y:clip;line-height:1.2;white-space:pre;letter-spacing:0;text-align:center;text-indent:0;color:var(--glowyx-scramble-text-front);visibility:hidden}",
  "[data-glowyx-scramble-text] [data-scramble-text-cell]::after{content:attr(data-still);color:var(--glowyx-scramble-text-light)}",
  // A word with many accents is narrower than its marks, and they would make the page wider.
  "[data-glowyx-scramble-text] [data-scramble-text-word] [data-scramble-text-noise],[data-glowyx-scramble-text] [data-scramble-text-word]::after{overflow:clip}",
  // At rest it stands on the last mark. No animation may hold it there: useReveal waits for all to be gone.
  "[data-glowyx-scramble-text] [data-scramble-text-noise]::before{content:attr(data-noise);display:block;height:3.6em;transform:translateY(-66.67%)}",
  "@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){",
  // It starts .1ms before the last mark ends, so that no frame falls between the two.
  `[data-glowyx-scramble-text] [data-scramble-text-cell]{animation:${ink}}`,
  `[data-glowyx-scramble-text] [data-scramble-text-run]{animation:${ink},glowyx-scramble-text-run var(--glowyx-scramble-text-duration) step-end var(--glowyx-scramble-text-at) backwards}`,
  "[data-glowyx-scramble-text] [data-scramble-text-cell]::after{animation:glowyx-scramble-text-still 1ms linear var(--glowyx-scramble-text-at) backwards}",
  "[data-glowyx-scramble-text] [data-scramble-text-noise]{animation:glowyx-scramble-text-lit var(--glowyx-scramble-text-duration) linear var(--glowyx-scramble-text-at)}",
  "[data-glowyx-scramble-text] [data-scramble-text-noise]::before{animation:glowyx-scramble-text-noise var(--glowyx-scramble-text-duration) steps(3) var(--glowyx-scramble-text-at)}",
  "[data-glowyx-scramble-text][data-reveal=armed] *,[data-glowyx-scramble-text][data-reveal=armed] *::before,[data-glowyx-scramble-text][data-reveal=armed] *::after,[data-glowyx-scramble-text][data-reveal=done] *,[data-glowyx-scramble-text][data-reveal=done] *::before,[data-glowyx-scramble-text][data-reveal=done] *::after{animation:none!important}",
  `[data-glowyx-scramble-text][data-reveal=armed] [aria-hidden] span{${waits}}`,
  `[data-glowyx-scramble-text][data-reveal=armed] [data-scramble-text-run]{${stillRow}}`,
  "[data-glowyx-scramble-text][data-reveal=armed] [data-scramble-text-cell]::after{visibility:visible;opacity:.45}}",
].join("");

export interface ScrambleTextOwnProps {
  /** The text to resolve: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /**
   * Characters to draw the noise from. Default: `+ × −`, and `· :` for narrow letters. A run that can't be
   * cut into letters and may wrap, such as a line of Thai, shows rows of `+` and `−` instead, and so does
   * every word of a text that runs both ways, such as Hebrew with an English name.
   */
  characters?: string | undefined;
  /**
   * Two lights: the noise as it resolves, and the one a letter cools from. Default: the theme's coral and
   * cobalt. Not `currentColor`: a mark would take the colour of its letter, which is hidden.
   */
  colors?: readonly string[] | undefined;
  /** Seconds each letter flickers before it resolves. Default `0.18`. */
  duration?: number | undefined;
  /** Seconds between one letter and the next. Default `0.022`, less in texts of more than 109 letters. */
  stagger?: number | undefined;
  /** Seconds to wait before the first letter. Default `0`. */
  delay?: number | undefined;
  /** Play again each time the text comes back into view. Default `false`: once. */
  replay?: boolean | undefined;
}

export type ScrambleTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  ScrambleTextOwnProps;

/** Text that comes through as static and resolves into words. Screen readers get the words alone. */
export const ScrambleText = forwardRef<HTMLElement, ScrambleTextProps>(function ScrambleText(
  {
    children,
    characters,
    colors,
    duration = 0.18,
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
  const [state, settle] = useReveal(ref, { replay, subject: text });
  const { dir, parts, count } = useMemo(() => cellsOf(text, characters), [text, characters]);
  const [front, light] = pickColors(colors, [coral, deepen(cobalt, 90)]);

  const gap =
    stagger === undefined ? Math.min(0.022, 2.4 / Math.max(1, count)) : safeSeconds(stagger);
  const from = safeSeconds(delay) + 0.08;
  let i = 0;
  const starts = parts.map((part) =>
    typeof part === "string" ? -1 : from + i++ * gap + part.jitter,
  );
  // Not always the last letter, because of the jitter.
  const latest = starts.reduce((best, at, k) => (at > (starts[best] ?? -1) ? k : best), 0);
  const onInkEnd = (event: AnimationEvent) => {
    if (event.animationName === "glowyx-scramble-text-ink") settle();
  };

  const own: Record<string, unknown> = {
    "data-glowyx-scramble-text": "",
    "data-reveal": state === "auto" ? undefined : state,
    className: cn("glowyx relative", className),
    style: {
      "--glowyx-scramble-text-front": front,
      "--glowyx-scramble-text-light": light,
      "--glowyx-scramble-text-duration": seconds(duration),
      "--glowyx-scramble-text-stagger": seconds(gap),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {/* `start-px`: where it falls by itself, Firefox makes a page wider that runs the other way. */}
        <span className="glowyx sr-only start-px select-none">{text}</span>
        {/* The key: new text is a new copy, so its letters come out of the static as well. */}
        <span key={text} aria-hidden="true" dir={dir}>
          {parts.map((part, k) =>
            typeof part === "string" ? (
              part
            ) : (
              // biome-ignore lint/suspicious/noArrayIndexKey: a place in the text is what a cell is
              <Fragment key={k}>
                {part.breaks && <wbr data-scramble-text-hyphen={part.hyphen ? "" : undefined} />}
                <span
                  data-scramble-text-cell={part.still && ""}
                  data-scramble-text-word={part.word && ""}
                  data-scramble-text-run={part.still ? undefined : ""}
                  data-still={part.still}
                  style={{ "--glowyx-scramble-text-at": seconds(starts[k] ?? 0) } as CSSProperties}
                  onAnimationEnd={k === latest ? onInkEnd : undefined}
                >
                  {part.letter}
                  {part.still && <span data-scramble-text-noise="" data-noise={part.noise} />}
                </span>
              </Fragment>
            ),
          )}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-scramble-text", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, own),
  });
});
