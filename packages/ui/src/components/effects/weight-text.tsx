"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type CSSProperties, Fragment, forwardRef, type ReactNode, useRef } from "react";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { useScrollAnimation } from "../../hooks/use-scroll-animation.js";
import { safeSeconds, seconds, within } from "../../lib/effect-numbers.js";
import { nearControl } from "../../lib/near-control.js";
import { textCopies } from "../../lib/text-copies.js";
import {
  orderOf,
  type PieceOrder,
  rightToLeft,
  type TextChildren,
  textOf,
  textPieces,
} from "../../lib/text-pieces.js";

/** Each new weight lays the text out again. More letters than this change as one, which is one weight. */
const longest = 40;
/** A slow swell looks as smooth with so many weights a second, for half the work or less. */
const framesPerSecond = 30;

/** Letters that are written from left to right, roughly: all but signs and digits. */
const leftToRight = /[A-Za-z\u00c0-\u058f\u0904-\u1fff\u2c00-\ufaff]/;

const root = "[data-glowyx-weight-text]";
const piece = "[data-weight-text-piece]";
const word = "[data-weight-text-word]";

const rest = "var(--glowyx-weight-text-rest)";
const peak = "var(--glowyx-weight-text-peak)";
/** Half a swell, from rest to the peak: a cosine, which starts and stops softly. */
const swell = [0, 0.146, 0.5, 0.854, 1];
/** Two of them, up and down again, over so many percent of a cycle. */
const frames = (percent: number) =>
  [...swell, ...swell.slice(0, -1).reverse()]
    .map((share, i, all) => {
      const at = `${(percent * i) / (all.length - 1)}%`;
      const last = i === all.length - 1 && percent < 100 ? `${at},to` : at;
      return `${last}{font-weight:calc(${rest} + var(--glowyx-weight-text-way)*${share})}`;
    })
    .join("");
/** How much of a cycle a letter in the wave is on its way. The others follow in the rest of it. */
const passing = 40;

const styles = [
  `@keyframes glowyx-weight-text-breathe{${frames(100)}}`,
  `@keyframes glowyx-weight-text-wave{${frames(passing)}}`,
  // A space has another width in each weight too, so those between the words keep theirs.
  `${piece},[data-weight-text-copy],[data-weight-text-space]{font-weight:${rest}}`,
  // Scrolling animates the root, and the pieces take their weight from there.
  `[data-weight-text-scroll]{font-weight:${rest}}[data-weight-text-scroll] :is(${piece},[data-weight-text-copy]){font-weight:inherit}`,
  // The twin is never seen or read. It gives the word the room of its heaviest form.
  `${word}::before{content:attr(data-text);visibility:hidden;font-weight:max(${rest},${peak})}`,
  `${word}::before,[data-weight-text-ink]{grid-area:1/1;min-width:0;overflow-wrap:anywhere}`,
  "@media screen and (prefers-reduced-motion:no-preference){",
  `[data-weight-text-loop] ${piece}{animation:var(--glowyx-weight-text-loop) var(--glowyx-weight-text-duration) steps(var(--glowyx-weight-text-steps)) calc(var(--glowyx-weight-text-index)*var(--glowyx-weight-text-stagger)) infinite}`,
  `[data-weight-text-hover] ${piece}{transition:font-weight var(--glowyx-weight-text-duration) ease calc(var(--glowyx-weight-text-index)*var(--glowyx-weight-text-stagger))}}`,
  `${root}[data-paused] ${piece}{animation-play-state:paused}`,
  `${root}[data-paused=asked] ${piece}{animation:none;font-weight:${rest}!important}`,
].join("");

/** Only with `hover`: these rules begin at whatever control is around the text. */
const hoverStyles = nearControl("[data-weight-text-hover]", `font-weight:${peak}`, ` ${piece}`);

export interface WeightTextOwnProps {
  /** The text: a string, a number, or a mix such as `Hello {name}`. No elements. */
  children?: TextChildren | undefined;
  /**
   * What changes the weight. `hover`: the pointer or the focus on the link or button around it.
   * `breathe`: the whole text swells and thins. `wave`: the weight runs through the letters. `scroll`:
   * it follows the text on its way to the middle of the window. Default `"hover"`.
   */
  motion?: "hover" | "breathe" | "wave" | "scroll" | undefined;
  /** The light end, from 100 to 900. Default `300`. */
  light?: number | undefined;
  /** The heavy end, from 100 to 900. Default `800`, and `700` in dark mode, where bold type looks fatter. */
  heavy?: number | undefined;
  /** Which of the two it rests at. Default `"light"`. */
  from?: "light" | "heavy" | undefined;
  /** Which letters change first, with `hover` and `wave`. Default `"start"`. */
  order?: PieceOrder | undefined;
  /** Seconds for a cycle of `breathe` and `wave`, or for one letter with `hover`. Default `3`, and `0.4` for `hover`. */
  duration?: number | undefined;
  /** Leaves it at rest until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
}

export type WeightTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  WeightTextOwnProps;

/** Letters of a variable font that grow bolder and lighter without moving the line. */
export const WeightText = forwardRef<HTMLElement, WeightTextProps>(function WeightText(
  {
    children,
    motion = "hover",
    light = 300,
    heavy,
    from = "light",
    order = "start",
    duration = motion === "hover" ? 0.4 : 3,
    paused = false,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  /** The first word. Browsers follow the way of a box through the window, and the root is only inline. */
  const first = useRef<HTMLSpanElement>(null);
  const time = safeSeconds(duration);
  const loops = motion === "breathe" || motion === "wave";
  const still = useStopped(paused);
  const stopped = still || (loops && time === 0);
  const running = useRunning(ref, stopped);

  const thin = String(within(light, 100, 900, 300));
  const thick =
    heavy === undefined
      ? "calc(800 - 100*var(--glow-dark,0))"
      : String(within(heavy, 100, 900, 800));
  const ends = from === "heavy" ? [thick, thin] : [thin, thick];
  useScrollAnimation(ref, [{ fontWeight: ends[0] ?? "" }, { fontWeight: ends[1] ?? "" }], {
    subject: first,
    to: "center",
    disabled: motion !== "scroll" || stopped,
  });

  const text = textOf(children);
  const { inline, parts } = textPieces(text);
  const rtl = rightToLeft.test(text);
  const count = parts.reduce(
    (sum, part) => sum + (typeof part === "string" ? 0 : part.letters.length),
    0,
  );
  const asOne = motion === "breathe" || motion === "scroll" || count > longest;
  const places = orderOf(count, order);
  const last = Math.max(1, ...places);

  let at = 0;
  const pieceOf = (letters: string) => (
    <span
      key={at}
      data-weight-text-piece=""
      className="glowyx [text-decoration:inherit]"
      style={{ "--glowyx-weight-text-index": places[at++] } as CSSProperties}
    >
      {letters}
    </span>
  );
  const firstWord = parts.findIndex((part) => typeof part !== "string");
  const box = (key: number, whole: string, ink: ReactNode) => (
    <span
      key={key}
      ref={key === firstWord ? first : undefined}
      data-weight-text-word=""
      data-text={whole}
      className="glowyx inline-grid max-w-full indent-0 [text-decoration:inherit]"
    >
      <span data-weight-text-ink="" className="glowyx [text-decoration:inherit]">
        {ink}
      </span>
    </span>
  );
  // Words in boxes would stand in the wrong order where both directions meet, and a text without
  // spaces has only one word. There the whole text has the room of its heaviest form.
  const together = (inline && !rtl) || (rtl && leftToRight.test(text));
  const drawn = parts.map((part, i) => {
    if (typeof part === "string") {
      if (!asOne || together) return part;
      return (
        // biome-ignore lint/suspicious/noArrayIndexKey: as below
        <span key={i} data-weight-text-space="" className="glowyx [text-decoration:inherit]">
          {part}
        </span>
      );
    }
    const ink = asOne ? part.text : part.letters.map(pieceOf);
    // biome-ignore lint/suspicious/noArrayIndexKey: words have no name but their place
    return together ? <Fragment key={i}>{ink}</Fragment> : box(i, part.text, ink);
  });
  const words = together ? box(firstWord, text, drawn) : drawn;

  const own: Record<string, unknown> = {
    "data-glowyx-weight-text": "",
    "data-weight-text-hover": motion === "hover" ? "" : undefined,
    "data-weight-text-loop": loops ? "" : undefined,
    "data-weight-text-scroll": motion === "scroll" ? "" : undefined,
    "data-paused": loops ? pausedValue(stopped, running) : stopped ? "asked" : undefined,
    className: cn("glowyx relative [text-decoration:inherit]", className),
    style: {
      "--glowyx-weight-text-rest": ends[0],
      "--glowyx-weight-text-peak": ends[1],
      "--glowyx-weight-text-way": `calc(${peak} - ${rest})`,
      "--glowyx-weight-text-duration": seconds(time),
      // The wave has gone through all letters when its cycle ends. Under a pointer they follow quickly.
      "--glowyx-weight-text-stagger": seconds(
        (time * (motion === "wave" ? 1 - passing / 100 : 0.6)) / last,
      ),
      ...(loops && {
        "--glowyx-weight-text-loop": `glowyx-weight-text-${asOne ? "breathe" : "wave"}`,
        // For each part between two keyframes.
        "--glowyx-weight-text-steps": Math.max(
          1,
          Math.round((time * (asOne ? 1 : passing / 100) * framesPerSecond) / 8),
        ),
      }),
      ...style,
    } as CSSProperties,
    children: (
      <>
        {textCopies({
          text,
          piece: "weight-text",
          ltr: !rtl && !together,
          children: asOne ? (
            <span
              data-weight-text-piece=""
              dir={rtl && !together ? "rtl" : undefined}
              className="glowyx [text-decoration:inherit]"
              style={{ "--glowyx-weight-text-index": 0 } as CSSProperties}
            >
              {words}
            </span>
          ) : rtl && !together ? (
            <span dir="rtl">{words}</span>
          ) : (
            words
          ),
        })}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-weight-text", precedence: "default" }}>{styles}</style>
        {motion === "hover" && (
          <style {...{ href: "glowyx-weight-text-hover", precedence: "default" }}>
            {hoverStyles}
          </style>
        )}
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
