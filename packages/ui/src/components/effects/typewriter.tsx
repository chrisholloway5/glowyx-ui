"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type AnimationEvent,
  type CSSProperties,
  forwardRef,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRender } from "../../hooks/use-render.js";
import { type RevealState, useReveal } from "../../hooks/use-reveal.js";
import { pausedValue, useRunning, useSpeed } from "../../hooks/use-running.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";
import { cutInOrder, rightToLeft } from "../../lib/text-pieces.js";

/** The colour of a letter that waits: .2% of its own, so the browser still counts the text as painted. */
const faint = "color:color-mix(in srgb,currentColor .2%,transparent)";
const own = "[data-glowyx-typewriter]";
const letter = "[data-typewriter-letter]";
const from =
  "calc(var(--glowyx-typewriter-delay) + var(--glowyx-typewriter-at) * var(--glowyx-typewriter-tick))";
const half = "var(--glowyx-typewriter-tick) / 2";
/** The caret's width. Its font size is .78em, which makes a box in the line about .92em tall. */
const wide = "var(--glowyx-typewriter-caret-width,max(2px,.07em))";

// Each phase has a clock with a name of its own: CSS starts no animation again whose name stays.
const styles = [
  // Coral, then cobalt in one step, then the text's own colour.
  `@keyframes glowyx-typewriter-ink{0%{${faint};animation-timing-function:step-end}.01%{color:var(--glowyx-typewriter-front);animation-timing-function:step-end}14%{color:var(--glowyx-typewriter-light)}}`,
  `@keyframes glowyx-typewriter-gone{from,to{${faint}}}`,
  "@keyframes glowyx-typewriter-caret{from,to{opacity:1}}",
  "@keyframes glowyx-typewriter-caret-back{from,to{opacity:1}}",
  "@keyframes glowyx-typewriter-rest{0%,30%,62%,72%{opacity:1}46%{opacity:.15}100%{opacity:0}}",
  "@keyframes glowyx-typewriter-typed{}",
  "@keyframes glowyx-typewriter-held{}",
  "@keyframes glowyx-typewriter-erased{}",
  `${own} ${letter}{position:relative}`,
  // Its content is empty: the attribute is the root's. `no-open-quote` would change the quotation marks of
  // the rest of the page.
  `${own}[data-caret] ${letter}::after{content:attr(data-caret);position:absolute;left:100%;top:50%;margin:-.6em .07em 0;width:${wide};height:1.2em;font-size:.78em;line-height:0;border-radius:1em;background:var(--glowyx-typewriter-front);box-shadow:0 0 .4em var(--glowyx-typewriter-front);opacity:0}`,
  `${own} ${letter}[data-rtl]::after{left:auto;right:100%}`,
  // In the line, without taking room: with an absolute box between its letters, Firefox breaks a text at
  // spaces only. Not right to left, where the browser would put a box in the line on the wrong side.
  `${own} [dir=ltr] ${letter}::after{position:relative;top:-.1em;left:max(3px,.13em);margin:0 0 0 min(-2px,-.07em);padding-left:${wide}}`,
  // Where nothing is typed, a text that ends shows its end.
  "@media (prefers-reduced-motion: reduce),(forced-colors: active),print{",
  `${own} [data-typewriter-final]{display:block}`,
  `${own} [data-typewriter-final] ~ [data-phase]{display:none}`,
  "}",
  "@media screen and (prefers-reduced-motion: no-preference) and (forced-colors: none){",
  `${own} [data-phase=type]{animation:glowyx-typewriter-typed var(--glowyx-typewriter-total) linear}`,
  `${own} [data-phase=hold]{animation:glowyx-typewriter-held var(--glowyx-typewriter-total) linear}`,
  `${own} [data-phase=erase]{animation:glowyx-typewriter-erased var(--glowyx-typewriter-total) linear}`,
  `${own} [data-phase=type] ${letter}{animation:glowyx-typewriter-ink min(.6s,14 * var(--glowyx-typewriter-tick)) ease-out ${from} backwards}`,
  `${own} [data-phase=type] ${letter}::after{animation:glowyx-typewriter-caret calc(var(--glowyx-typewriter-for,1) * var(--glowyx-typewriter-tick)) linear ${from}}`,
  `${own} [data-phase=type] ${letter}[data-last=rest]::after{animation:glowyx-typewriter-rest 1.6s ease-in-out ${from}}`,
  `${own} [data-phase=hold] ${letter}[data-last=hold]::after{animation:glowyx-typewriter-caret var(--glowyx-typewriter-total) linear}`,
  `${own} [data-phase=erase] ${letter}{animation:glowyx-typewriter-gone 1ms linear calc(var(--glowyx-typewriter-off) * ${half}) forwards}`,
  `${own} [data-phase=erase] ${letter}::after{animation:glowyx-typewriter-caret-back calc(var(--glowyx-typewriter-gap,1) * ${half}) linear calc((var(--glowyx-typewriter-off) - var(--glowyx-typewriter-gap,1)) * ${half})}`,
  ["[data-reveal=armed]", "[data-reveal=done]", "[data-paused=asked]"]
    .map((state) => `${own}${state} *,${own}${state} *::after`)
    .join(","),
  "{animation:none!important}",
  `${own}[data-reveal=armed] ${letter}{${faint}}`,
  `${own}[data-paused] *,${own}[data-paused] *::after{animation-play-state:paused!important}`,
  "}",
].join("");

/** Nothing in it says which way it runs: digits, spaces, punctuation and currency. */
const neutral = /^[\s!-@[-`{-~\u00a0-\u00bf\u2000-\u206f\u20a0-\u20bf]*$/;

/** Ticks the caret stands alone before the first letter. */
const lead = 8;

/** Extra ticks after a comma or the end of a sentence. */
function pauseAfter(text: string): number {
  return /[.!?]$/.test(text) ? 9 : /[,;:]$/.test(text) ? 5 : 0;
}

interface Piece {
  text: string;
  /** Tick it appears at. */
  at: number;
  /** Ticks until the next one appears. */
  for: number;
  /** Its letters, which is how long it takes to erase. */
  size: number;
  /** Letters from here to the end. */
  off: number;
  rtl: boolean;
}

/** Cuts a text up and gives every piece its turn. A tick is the time of one letter. */
function plan(text: string): { ltr: boolean; pieces: Piece[]; ticks: number; letters: number } {
  const { ltr, pieces: parts } = cutInOrder(text);
  const pieces: Piece[] = [];
  let ticks = lead;
  let letters = 0;
  let rtl = rightToLeft.test(parts[0] ?? "");
  parts.forEach((piece, i) => {
    // Its letters without combining marks.
    const size = /^\s/.test(piece)
      ? 1
      : Array.from(piece.replace(/[\u0300-\u036f]|\u200d|\ufe0f/g, "")).length;
    // A space or a number goes on the way the word before it went.
    if (!neutral.test(piece)) rtl = rightToLeft.test(piece);
    // Only before a space: a version, a time or an address is typed without a stop.
    const slot = size + (/^\s/.test(parts[i + 1] ?? "") ? pauseAfter(piece) : 0);
    pieces.push({ text: piece, at: ticks, for: slot, size, off: 0, rtl });
    ticks += slot;
    letters += size;
  });
  let off = letters;
  for (const piece of pieces) {
    piece.off = off;
    off -= piece.size;
  }
  return { ltr, pieces, ticks, letters };
}

type Phase = "type" | "hold" | "erase";

interface Now {
  subject: string;
  /** Texts begun since the start. It keeps counting when the cycle goes round. */
  step: number;
  phase: Phase;
}

interface Told {
  subject: string;
  /** From `useSpeed`: `paused` is set, or the speed is 0 or less. */
  stopped: boolean;
  state: RevealState;
  goesOn: boolean;
}

/** Where the text has to be, whatever its clock says. The same object when nothing changes. */
function follow(now: Now, { subject, stopped, state, goesOn }: Told): Now {
  const first = now.step === 0 && now.phase === "type";
  // New texts start typing at once.
  if (now.subject !== subject) return { subject, step: 0, phase: "type" };
  // Paused, the text is all there. When it goes on, it is held for its interval first.
  if (stopped) return now.phase === "hold" ? now : { ...now, phase: "hold" };
  // Off screen and not seen yet: a new beginning, whatever came before it.
  if (state === "armed") return first ? now : { subject, step: 0, phase: "type" };
  // The first of several is whole without its clock's event, so the cycle goes on from there.
  if (state === "done" && first && goesOn) return { ...now, phase: "hold" };
  return now;
}

/** Custom properties of this effect. One without a value is left out. */
function vars(values: Record<string, string | number | undefined>): CSSProperties {
  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => [`--glowyx-typewriter-${name}`, value]),
  ) as CSSProperties;
}

export interface TypewriterOwnProps {
  /** The text to type. With several, each is typed, held and erased before the next. */
  text: string | readonly string[];
  /**
   * Typing speed multiplier: `2` is twice as fast, `0` or less holds still, as `paused` does. `1` is
   * 24 letters a second, and faster in long texts, so that none takes more than 3 seconds. Default `1`.
   */
  speed?: number | undefined;
  /** Seconds each text stays before it is erased. Only for several texts. Default `2`. */
  interval?: number | undefined;
  /** Start again after the last text. `false` stops there and leaves it on the page. Default `true`. */
  loop?: boolean | undefined;
  /** Show the caret. Default `true`. */
  caret?: boolean | undefined;
  /**
   * Two lights: the caret with the letters it has just typed, and the one they cool from. Default: the
   * theme's coral and cobalt.
   */
  colors?: readonly string[] | undefined;
  /** Seconds to wait before the first text. Default `0`. */
  delay?: number | undefined;
  /**
   * Type the text again each time it comes back into view. Only for one text: several already repeat.
   * Default `false`.
   */
  replay?: boolean | undefined;
  /** Show the current text whole and stay on it until it is `false` again. Default `false`. */
  paused?: boolean | undefined;
  /** What screen readers read instead of the texts joined with commas. */
  label?: string | undefined;
}

export type TypewriterProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  TypewriterOwnProps;

/**
 * Text that types itself, each letter lit from the caret as it lands. Several texts take turns: give
 * people a button that sets `paused`, and keep them out of links and buttons, whose name they'd change.
 */
export const Typewriter = forwardRef<HTMLElement, TypewriterProps>(function Typewriter(
  {
    text,
    speed,
    interval = 2,
    loop = true,
    caret = true,
    colors,
    delay = 0,
    replay = false,
    paused = false,
    label,
    render,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const texts = typeof text === "string" ? [text] : text;
  const several = texts.length > 1;
  const subject = texts.join("\n");
  const { rate, stopped } = useSpeed(speed, paused);
  const [state, settle] = useReveal(ref, { replay: replay && !several, subject });
  const running = useRunning(ref, stopped);
  const [now, setNow] = useState<Now>({ subject, step: 0, phase: "type" });
  const index = several ? now.step % texts.length : 0;
  const goesOn = several && (loop || index < texts.length - 1);
  // During render, not in an effect: nothing wrong is ever painted.
  const next = follow(now, { subject, stopped, state, goesOn });
  if (next !== now) setNow(next);

  const current = texts[index] ?? "";
  const { ltr, pieces, ticks, letters } = useMemo(() => plan(current), [current]);
  /** Seconds for one letter. */
  const tick = Math.min(1 / 24, 3 / ticks) / rate;
  /** Half ticks the caret waits before the next text. */
  const rest = Math.ceil(0.6 / tick);
  const stay = safeSeconds(interval);
  /** The first text is being typed: the reveal decides, and `delay` counts. */
  const first = now.step === 0 && now.phase === "type";
  const wait = first ? safeSeconds(delay) : 0;
  const total = {
    type: wait + ticks * tick + (goesOn ? stay : 1.6),
    // A clock of 0 s would end before anybody hears it.
    hold: Math.max(0.001, stay),
    erase: ((letters + rest) * tick) / 2,
  }[now.phase];

  const onClockEnd = (event: AnimationEvent) => {
    // The letters' own ends pass through here by the dozen.
    if (event.target !== event.currentTarget) return;
    if (!several) settle();
    else if (!goesOn) setNow({ ...now, phase: "hold" });
    else if (now.phase === "erase") setNow({ subject, step: now.step + 1, phase: "type" });
    else setNow({ ...now, phase: "erase" });
  };

  const typed = (
    <span
      key={`${subject}:${now.step}`}
      data-phase={now.phase === "hold" && !goesOn ? "whole" : now.phase}
      // Over the sizers. The .1em keeps a rounding error from wrapping the line.
      className={
        several
          ? "glowyx absolute inset-y-0 start-0 -end-[0.1em] [text-decoration:inherit]"
          : undefined
      }
      style={vars({ total: seconds(total) })}
      onAnimationEnd={onClockEnd}
    >
      {/* Here and not around it, where it would move the text to the left of a right-to-left page. */}
      <span dir={ltr ? "ltr" : undefined}>
        <span
          data-typewriter-letter=""
          data-rtl={pieces[0]?.rtl ? "" : undefined}
          style={vars({
            at: 0,
            for: lead,
            off: goesOn ? letters + rest : undefined,
            gap: goesOn ? rest : undefined,
          })}
        />
        {pieces.map((piece, i) => {
          const last = i === pieces.length - 1;
          const slot = last && goesOn ? Number((stay / tick + piece.for).toFixed(4)) : piece.for;
          return (
            <span
              key={piece.at}
              data-typewriter-letter=""
              data-rtl={piece.rtl ? "" : undefined}
              data-last={last ? (goesOn ? "hold" : "rest") : undefined}
              style={vars({
                at: piece.at,
                for: slot === 1 ? undefined : slot,
                off: goesOn ? piece.off : undefined,
                gap: goesOn && piece.size !== 1 ? piece.size : undefined,
              })}
            >
              {piece.text}
              {/* Between its absolute carets, Firefox breaks a right-to-left text at spaces only. */}
              {!ltr && /[-\u2010-\u2014]$/.test(piece.text) && <wbr />}
            </span>
          );
        })}
      </span>
    </span>
  );

  const end = texts[texts.length - 1] ?? "";
  const [front, light] = pickColors(colors, [coral, deepen(cobalt, 90)]);
  const ownProps: Record<string, unknown> = {
    "data-glowyx-typewriter": "",
    "data-caret": caret ? "" : undefined,
    "data-reveal": first && state !== "auto" ? state : undefined,
    "data-paused": first ? undefined : pausedValue(stopped, running),
    className: cn(
      "glowyx relative",
      // Without kerning, ligatures and trimmed brackets, a text in pieces is as wide as the sizer that is whole.
      several &&
        // From the start of that room: in a centred headline, a short text would stand away from the sentence.
        "inline-grid max-w-full text-start indent-0 [font-kerning:none] [font-variant-ligatures:none] [text-decoration:inherit] [text-spacing-trim:space-all]",
      className,
    ),
    style: {
      ...vars({ front, light, delay: seconds(wait), tick: seconds(tick) }),
      ...style,
    },
    children: (
      <>
        <span className="glowyx sr-only select-none">{label ?? texts.join(", ")}</span>
        <span
          aria-hidden="true"
          className={several ? "glowyx contents [text-decoration:inherit]" : undefined}
        >
          {several &&
            // All in one cell, which is then as wide as the widest text and as tall as the tallest.
            texts.map((one, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: two texts may be the same.
                key={i}
                data-typewriter-size={one}
                className="glowyx invisible col-start-1 row-start-1 min-w-0 select-none before:content-[attr(data-typewriter-size)]"
              />
            ))}
          {several && !loop && (
            <span
              data-typewriter-final=""
              className="glowyx absolute inset-y-0 start-0 -end-[0.1em] [display:none] [text-decoration:inherit]"
            >
              <span dir={rightToLeft.test(end) ? undefined : "ltr"}>{end}</span>
            </span>
          )}
          {typed}
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-typewriter", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "span",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"span">(props, ownProps),
  });
});
