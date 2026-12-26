"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import { type AnimationEvent, type CSSProperties, forwardRef, useRef, useState } from "react";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { safeSeconds, seconds } from "../../lib/effect-numbers.js";
import { cobalt, coral, deepen, pickColors } from "../../lib/glow.js";

const defaultColors = [coral, deepen(cobalt, 90)];

/** Seconds that one word takes to replace another, and that the new one takes to cool. */
const change = 0.56;
const cooling = 1.1;

const root = "[data-glowyx-rotating-text]";
const wipe = `${change}s cubic-bezier(.6,0,.3,1)`;
/** A move of so many per cent in reading order. */
const move = (percent: number) =>
  `{transform:translateX(calc(var(--glowyx-rotating-text-way,1) * ${percent}%))`;
const styles = [
  // Each word is a window that slides while its content slides back, so the letters stand still.
  `@keyframes glowyx-rotating-text-open{from${move(-100)}}}`,
  `@keyframes glowyx-rotating-text-open-hold{from${move(100)}}}`,
  `@keyframes glowyx-rotating-text-close{to${move(100)}}}`,
  `@keyframes glowyx-rotating-text-close-hold{to${move(-100)}}}`,
  "@keyframes glowyx-rotating-text-ink{from,45%{color:var(--glowyx-rotating-text-light)}}",
  `@keyframes glowyx-rotating-text-beam{from{transform:translateX(0);opacity:0}10%,80%{opacity:1}to${move(100)};opacity:0}}`,
  "@keyframes glowyx-rotating-text-clock{}",
  "@keyframes glowyx-rotating-text-gone{to{visibility:hidden}}",
  `${root} [data-state=out]{visibility:hidden}`,
  // Where nothing moves, words that come to an end show the last one.
  `@media (prefers-reduced-motion: reduce),print{${root} [data-rotating-text-final]{display:block}${root} [data-rotating-text-final] ~ [data-rotating-text-slot]{display:none}}`,
  "@media screen and (prefers-reduced-motion: no-preference){",
  `${root} [data-rotating-text-pair]:not([data-ended]){animation:glowyx-rotating-text-clock var(--glowyx-rotating-text-total) linear}`,
  // Inherited, not visible: a word must not show in a slide or a panel that is hidden. When its window
  // is closed it goes for good, or a slanted letter leaves a sliver on the edge. In an animation of its
  // own, because Chromium moves only transform and opacity off the main thread.
  `${root} [data-state=out]{visibility:inherit;animation:glowyx-rotating-text-close ${wipe} forwards,glowyx-rotating-text-gone 0s ${change}s forwards}`,
  `${root} [data-state=out] [data-rotating-text-hold]{animation:glowyx-rotating-text-close-hold ${wipe} forwards}`,
  `${root} [data-state=in]{animation:glowyx-rotating-text-open ${wipe}}`,
  `${root} [data-state=in] [data-rotating-text-hold]{animation:glowyx-rotating-text-open-hold ${wipe}}`,
  // Never longer than the word's turn: the next change draws it in plain ink.
  `${root} [data-state=in] [data-rotating-text-ink]{animation:glowyx-rotating-text-ink min(${cooling}s,var(--glowyx-rotating-text-total)) ease-out}`,
  `${root} [data-rotating-text-beam]{animation:glowyx-rotating-text-beam ${wipe}}}`,
  // Asked to stop, it finishes the change it is in and stops the clock, so whole words are left. Out
  // of sight, everything holds where it is. Important, because the rules above are more specific.
  `${root}[data-paused] [data-rotating-text-pair],${root}[data-paused]:not([data-paused=asked]) *{animation-play-state:paused!important}`,
].join("");

export interface RotatingTextOwnProps {
  /** The words to show in turn. Short phrases work too. */
  words: readonly string[];
  /** Seconds each word stays before the next change begins. Default `2`. */
  interval?: number | undefined;
  /** Start again after the last word. `false` stops there. Default `true`. */
  loop?: boolean | undefined;
  /** Two lights: the beam that crosses, and the one the new word cools from. Default: the theme's coral and cobalt. */
  colors?: readonly string[] | undefined;
  /** Stay on the current word until it is `false` again. A change that has begun is finished first. Default `false`. */
  paused?: boolean | undefined;
  /** What screen readers read instead of the words joined with commas. */
  label?: string | undefined;
}

export type RotatingTextProps = Omit<UseRenderComponentProps<"span">, "ref" | "children"> &
  RotatingTextOwnProps;

/** Holds the room a word needs, and shows nothing. */
function Size({ text, className }: { text: string; className?: string }) {
  return (
    <span
      data-rotating-text-size={text}
      className={cn(
        "glowyx invisible col-start-1 row-start-1 min-w-0 select-none before:content-[attr(data-rotating-text-size)]",
        className,
      )}
    />
  );
}

/** A word in its window. */
function Word({ text, state }: { text: string; state?: "in" | "out" | undefined }) {
  return (
    <span
      data-state={state}
      className={cn(
        "glowyx absolute inset-0 overflow-hidden [text-decoration:inherit]",
        state === "out" && "select-none",
      )}
    >
      <span
        data-rotating-text-hold=""
        className="glowyx absolute inset-0 box-border px-[0.1em] py-[0.2em] [text-decoration:inherit]"
      >
        <span data-rotating-text-ink="">{text}</span>
      </span>
    </span>
  );
}

/** Shows one word at a time in the same place: a thin light crosses, and the next word is behind it. */
export const RotatingText = forwardRef<HTMLElement, RotatingTextProps>(function RotatingText(
  {
    words,
    interval = 2,
    loop = true,
    colors,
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
  const stopped = useStopped(paused);
  const running = useRunning(ref, stopped);

  const subject = words.join("\n");
  const [now, setNow] = useState({ subject, step: 0, ended: false });
  // During render, not in an effect: new words are never painted at the old one's place first.
  if (now.subject !== subject) setNow({ subject, step: 0, ended: false });

  const count = Math.max(1, words.length);
  const index = now.step % count;
  const word = words[index] ?? "";
  const goesOn = words.length > 1 && (loop || index < words.length - 1);
  /** The word that is wiped away, while there is one. It can be empty. */
  const before = now.step > 0 && !now.ended ? words[(now.step - 1) % count] : undefined;
  const changing = before !== undefined;
  const stay = safeSeconds(interval);
  // Never 0: such an animation ends at once even while it is paused, before anybody listens.
  const total = !changing ? Math.max(0.001, stay) : goesOn ? stay + change : cooling;

  const [front, light] = pickColors(colors, defaultColors);
  const own: Record<string, unknown> = {
    "data-glowyx-rotating-text": "",
    "data-paused": pausedValue(stopped, running),
    className: cn(
      "glowyx relative inline-grid max-w-full [text-decoration:inherit] rtl:[--glowyx-rotating-text-way:-1]",
      // In a centred headline, a short word would stand in the middle of the longest one's room, away
      // from the sentence. An indented paragraph would indent each word as well.
      "text-start indent-0",
      className,
    ),
    style: {
      "--glowyx-rotating-text-front": front,
      "--glowyx-rotating-text-light": light,
      "--glowyx-rotating-text-total": seconds(total),
      ...style,
    } as CSSProperties,
    children: (
      <>
        <span className="glowyx sr-only select-none">{label ?? words.join(", ")}</span>
        <span aria-hidden="true" className="glowyx contents [text-decoration:inherit]">
          {words.map((text, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a word may be there twice.
            <Size key={i} text={text} />
          ))}
          {words.length > 1 && !loop && (
            <span
              data-rotating-text-final=""
              className="glowyx absolute inset-0 [display:none] [text-decoration:inherit]"
            >
              {words[words.length - 1]}
            </span>
          )}
          <span
            data-rotating-text-slot=""
            className="glowyx absolute inset-0 [text-decoration:inherit]"
          >
            <span
              key={`${subject}:${now.step}`}
              data-rotating-text-pair=""
              data-ended={!goesOn && !changing ? "" : undefined}
              // The padding inside is room for the glow, slanted letters and tails, which the windows
              // would cut off. The margins here take it back. The pixel is for Firefox: rounded, the pair
              // came out a hair narrower than the widest phrase, which then broke in two.
              className="glowyx relative -mx-[0.1em] -my-[0.2em] inline-grid max-w-[calc(100%_+_0.2em_+_1px)] overflow-hidden align-top [text-decoration:inherit]"
              onAnimationEnd={(event: AnimationEvent) => {
                // The clock's end, not that of a word inside.
                if (event.target !== event.currentTarget) return;
                setNow((was) =>
                  goesOn ? { ...was, step: was.step + 1, ended: false } : { ...was, ended: true },
                );
              }}
            >
              {changing && <Size text={before} className="box-border px-[0.1em] py-[0.2em]" />}
              <Size text={word} className="box-border px-[0.1em] py-[0.2em]" />
              {changing && <Word text={before} state="out" />}
              <Word text={word} state={changing ? "in" : undefined} />
              {changing && (
                <span
                  data-rotating-text-beam=""
                  className="glowyx pointer-events-none absolute inset-[0.1em] opacity-0 before:absolute before:inset-y-0 before:-start-px before:w-[max(2px,0.05em)] before:rounded-full before:bg-(--glowyx-rotating-text-front) before:shadow-[0_0_0.35em_var(--glowyx-rotating-text-front)] before:content-[''] forced-colors:hidden"
                />
              )}
            </span>
          </span>
        </span>
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-rotating-text", precedence: "default" }}>{styles}</style>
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
