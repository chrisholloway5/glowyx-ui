"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { UseRenderComponentProps } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRender } from "../../hooks/use-render.js";
import { pausedValue, useRunning, useStopped } from "../../hooks/use-running.js";
import { useScrollProgress } from "../../hooks/use-scroll-progress.js";
import { safeSeconds, seconds, within } from "../../lib/effect-numbers.js";
import { cobalt } from "../../lib/glow.js";
import { rightToLeft, textPieces } from "../../lib/text-pieces.js";

const sizes = {
  sm: { width: 96, className: "size-24" },
  md: { width: 128, className: "size-32" },
  lg: { width: 176, className: "size-44" },
};

/** The ring is drawn 128 units wide, whatever its size. */
const MIDDLE = 64;
/** From the middle to the outer edge of the letters. */
const EDGE = 59;
/** The height of a capital, as a share of the letters' size. */
const CAPITAL = 0.72;
/** The room between two letters beyond their own width, as a share of their size. */
const OPEN = 0.12;
/** No letter is smaller than this, in pixels, while the text may go round less often. */
const LEAST = 9;
/** Seconds to run up to full pace, and to glide to rest. */
const GLIDE = 0.6;
/** So many pixels of scrolling turn the ring as far as it turns by itself in a second. */
const PIXELS = 40;

const turning = (spin: string) =>
  `[data-glowyx-text-ring][data-spin=${spin}] [data-text-ring-letters]`;
const styles = [
  "@keyframes glowyx-text-ring-turn{from{rotate:0deg}to{rotate:360deg}}",
  `@media (prefers-reduced-motion: no-preference){${turning("scroll")}{will-change:rotate}`,
  `${turning("always")},${turning("hover")}{animation:glowyx-text-ring-turn `,
  "var(--glowyx-text-ring-duration) linear infinite var(--glowyx-text-ring-way)}}",
  "[data-glowyx-text-ring][data-paused] [data-text-ring-letters]{animation-play-state:paused}",
].join("");

/**
 * About how wide a text is in capitals of an ordinary typeface, as a share of their size. A server
 * can't measure, and has to draw the finished ring. What this is wrong by goes between the letters.
 */
function widthOf(text: string): number {
  let width = 0;
  for (const letter of text.toUpperCase()) {
    if (/[ .,:;!|'’·•IJ]/.test(letter)) width += 0.29;
    else if (/[\u0590-\u109f]/.test(letter)) width += 0.58;
    // An emoji has two code units, and is as wide as it is high, as these letters are.
    else if (letter.length > 1 || /[MW@%\u2e80-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(letter)) {
      width += 1;
    }
    // Signs above and below a letter take no room.
    else if (!/[\u0300-\u036f\u200b-\u200f]/.test(letter)) width += 0.69;
  }
  return width;
}

const round = (value: number) => Number(value.toFixed(2));

interface RingOptions {
  text: string;
  separator: string;
  repeat: number | "auto";
  /** How wide the ring is, in pixels. */
  width: number;
  inside: boolean;
  id: string;
}

/** The letters on their circle. The first text has its middle at the top, or at the foot when it is read from inside. */
function ring({ text, separator, repeat, width, inside, id }: RingOptions): ReactElement {
  const line = text + separator;
  // Letters that hang together, as in Arabic or Hindi, can't be set apart one by one.
  const whole = textPieces(line).parts.some(
    (part) => typeof part !== "string" && part.letters.length === 1 && [...part.text].length > 1,
  );
  const lengthOf = (words: string) => widthOf(words) + (whole ? 0 : OPEN * [...words].length);
  const once = lengthOf(line);
  const turn = 2 * Math.PI;
  // Seen from outside the letters stand on the circle, and larger ones make it smaller.
  const inward = inside ? 0 : CAPITAL;
  /** The size at which the text goes round so many times. */
  const fit = (times: number) => (turn * EDGE) / (times * once + turn * inward);

  const unit = (2 * MIDDLE) / width;
  const wished = Math.max(LEAST, 5 + 0.055 * width) * unit;
  let times = Math.round(
    repeat === "auto" ? (turn * EDGE) / wished / once - (turn * inward) / once : repeat,
  );
  times = within(times, 1, 24, 1);
  if (repeat === "auto" && times > 1 && fit(times) < LEAST * unit) times -= 1;

  const size = round(Math.min(fit(times), wished * 1.35));
  const radius = round(EDGE - inward * size);
  const around = turn * radius;
  /** Half of the first text, in units along the circle. */
  const half = (lengthOf(text) / once) * (around / times / 2);
  const degrees = (length: number) => round((length / around) * 360);

  if (!whole) {
    const sweep = inside ? 0 : 1;
    const top = inside ? MIDDLE + radius : MIDDLE - radius;
    const down = inside ? -2 * radius : 2 * radius;
    // Firefox reads the length on the text, Safari on the path. The mark without a width at the end
    // makes the room after the last letter as large as the others. Chromium still makes that 0.7 too
    // small: with half of it taken off here, nobody is wrong by more than the other half.
    const length = { textLength: round(around - 0.35), lengthAdjust: "spacing" } as const;
    return (
      <>
        <defs>
          <path
            id={id}
            d={`M${MIDDLE} ${top}a${radius} ${radius} 0 1 ${sweep} 0 ${down}a${radius} ${radius} 0 1 ${sweep} 0 ${-down}`}
          />
        </defs>
        <text
          {...length}
          fontSize={size}
          transform={`rotate(${degrees(inside ? half : -half)} ${MIDDLE} ${MIDDLE})`}
        >
          <textPath href={`#${id}`} {...length}>
            {`${line.repeat(times).replace(/ /g, "\u00a0")}\u200b`}
          </textPath>
        </text>
      </>
    );
  }

  const words = line.split(" ").filter(Boolean);
  const gap =
    (around / times - words.reduce((sum, word) => sum + widthOf(word) * size, 0)) / words.length;
  const way = rightToLeft.test(line) === inside ? 1 : -1;
  let at = -half;
  return (
    <>
      {Array.from({ length: times }, () => words)
        .flat()
        .map((word, i) => {
          const length = widthOf(word) * size;
          const middle = at + length / 2;
          at += length + gap;
          // A word is straight: half of its rise over the circle goes below it.
          const from = radius - length ** 2 / (16 * radius);
          return (
            <text
              // biome-ignore lint/suspicious/noArrayIndexKey: the words have no state, and most come more than once
              key={i}
              x={MIDDLE}
              y={round(inside ? MIDDLE + from : MIDDLE - from)}
              fontSize={size}
              textAnchor="middle"
              transform={`rotate(${degrees(way * middle)} ${MIDDLE} ${MIDDLE})`}
            >
              {word}
            </text>
          );
        })}
    </>
  );
}

/** What turns the ring. None with reduced motion. */
const clocks = (element: Element | null) => element?.getAnimations?.() ?? [];

export interface TextRingOwnProps {
  /** The words on the ring. Up to about 30 letters go round once at a good size. */
  text: string;
  /** What stands between two of them. Default `" · "`. */
  separator?: string | undefined;
  /**
   * How often the text goes round. `"auto"` fills the ring with letters of a good size, and `1` sets
   * the text once, with open spacing. Default `"auto"`.
   */
  repeat?: number | "auto" | undefined;
  /** The diameter: 96, 128 or 176 px. Any other comes by `className`, such as `size-40`. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** From where the words are read: from outside they stand on the circle, from inside they hang in it. Default `"outside"`. */
  reading?: "outside" | "inside" | undefined;
  /**
   * What turns the ring: time, the pointer or the focus on it, the page as it scrolls, or nothing.
   * Default `"always"`.
   */
  spin?: "always" | "hover" | "scroll" | "never" | undefined;
  /**
   * Seconds for a whole turn; a bigger number is slower. By scrolling, 40 px count as a second.
   * Another duration while it turns puts the ring in another place. Default `18`.
   */
  duration?: number | undefined;
  /** Turns against the clock. Default `false`. */
  reverse?: boolean | undefined;
  /** Holds the ring where it is. It goes on from there. Default `false`. */
  paused?: boolean | undefined;
  /** `"card"` puts a round card behind it. Default `"plain"`. */
  variant?: "plain" | "card" | undefined;
}

export type TextRingProps = Omit<UseRenderComponentProps<"div">, "ref"> & TextRingOwnProps;

/**
 * A round seal: words that turn slowly round whatever is in the middle, an icon, a picture or a button.
 * They are read aloud once. `render={<a href="…" />}` makes the whole circle a link.
 */
export const TextRing = forwardRef<HTMLElement, TextRingProps>(function TextRing(
  {
    text,
    separator = " · ",
    repeat = "auto",
    size = "md",
    reading = "outside",
    spin = "always",
    duration = 18,
    reverse = false,
    paused = false,
    variant = "plain",
    render,
    className,
    style,
    children,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const id = `glowyx-text-ring-${useId().replace(/[^\w-]/g, "")}`;
  const words = text.replace(/\s+/g, " ").trim();
  const still = useStopped(paused);
  const stopped = still || safeSeconds(duration) === 0;
  const running = useRunning(ref, stopped);
  const reduced = useReducedMotion();

  // Only a small ring needs other letters than the server drew.
  const measured = useElementSize(ref)?.width || sizes[size].width;
  const width = measured < sizes.sm.width ? measured : sizes[size].width;

  /** Whether the pointer or the focus is on it. */
  const [wanted, setWanted] = useState(false);
  /** 0 at rest, 1 at full pace. */
  const pace = useRef(0);
  /** Where `pace` rests, 0 or 1, or -1 while it is on its way. */
  const [arrived, setArrived] = useState(0);
  const goal = wanted ? 1 : 0;

  const attach = useCallback(
    (root: HTMLElement) => {
      if (spin !== "hover") return undefined;
      const by = { pointer: false, focus: false };
      const tell = (now: Partial<typeof by>) => {
        Object.assign(by, now);
        setWanted(by.pointer || by.focus);
      };
      const enter = ({ pointerType }: PointerEvent) => tell({ pointer: pointerType !== "touch" });
      const leave = () => tell({ pointer: false });
      const focus = ({ target }: FocusEvent) =>
        tell({ focus: (target as Element).matches(":focus-visible") });
      const blur = () => tell({ focus: false });
      root.addEventListener("pointerenter", enter);
      root.addEventListener("pointerleave", leave);
      root.addEventListener("focusin", focus);
      root.addEventListener("focusout", blur);
      return () => {
        root.removeEventListener("pointerenter", enter);
        root.removeEventListener("pointerleave", leave);
        root.removeEventListener("focusin", focus);
        root.removeEventListener("focusout", blur);
        setWanted(false);
      };
    },
    [spin],
  );
  useAttach(ref, attach);

  const setPace = useCallback((next: number) => {
    pace.current = next;
    // Never 0: Chromium draws an animation that is paused at rate 0 at its first frame.
    for (const clock of clocks(drawing.current)) clock.playbackRate = Math.max(next, 0.001);
  }, []);
  useIsomorphicLayoutEffect(() => {
    setPace(spin === "hover" ? 0 : 1);
    setArrived(0);
  }, [spin, setPace]);
  useFrame(
    (delta) => {
      const next = pace.current + (wanted ? delta : -delta) / GLIDE;
      setPace(within(next, 0, 1, goal));
      setArrived(pace.current === goal ? goal : -1);
    },
    spin === "hover" && running && !reduced && arrived !== goal,
  );
  const turns = spin === "always" || (spin === "hover" && (wanted || arrived !== 0));

  const scrolls = spin === "scroll" && !stopped && !reduced;
  const angle = useRef(0);
  const last = useRef<number | null>(null);
  useScrollProgress(
    ref,
    (_, offset) => {
      // From where it is: a page that opens far down begins without a jump.
      const gone = offset - (last.current ?? offset);
      last.current = offset;
      angle.current += ((reverse ? -gone : gone) / (PIXELS * duration)) * 360;
      if (drawing.current) drawing.current.style.rotate = `${round(angle.current)}deg`;
    },
    { disabled: !scrolls },
  );
  useEffect(() => {
    // What is scrolled while it stands still doesn't count when it goes on.
    if (!scrolls) last.current = null;
    if (spin === "scroll") return;
    angle.current = 0;
    drawing.current?.style.removeProperty("rotate");
  }, [scrolls, spin]);

  const own: Record<string, unknown> = {
    "data-glowyx-text-ring": "",
    "data-spin": spin,
    "data-paused": pausedValue(
      stopped,
      spin === "scroll" || spin === "never" || (running && turns),
    ),
    className: cn(
      "glowyx relative isolate box-border inline-flex shrink-0 items-center justify-center rounded-full p-0 align-middle",
      "font-medium text-foreground uppercase no-underline [font-family:inherit]",
      // What it lies over can be pressed through it, unless it is a link itself or waits for the pointer.
      spin !== "hover" && "pointer-events-none [&:is(a,button)]:pointer-events-auto",
      "[&:is(a,button)]:cursor-(--glowyx-cursor-action,pointer)",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      sizes[size].className,
      variant === "card"
        ? "border border-border bg-card text-card-foreground shadow-sm"
        : "border-0 bg-transparent",
      className,
    ),
    style: {
      "--glowyx-text-ring-duration": seconds(duration),
      "--glowyx-text-ring-way": reverse ? "reverse" : "normal",
      ...style,
    } as CSSProperties,
    children: (
      <>
        {words && <span className="glowyx sr-only">{words}</span>}
        {/* A square that turns would make the page wider with its corners. */}
        <span
          aria-hidden="true"
          className="glowyx pointer-events-none absolute inset-0 select-none overflow-hidden"
        >
          <svg
            ref={drawing as RefObject<SVGSVGElement>}
            aria-hidden="true"
            data-text-ring-letters=""
            viewBox={`0 0 ${2 * MIDDLE} ${2 * MIDDLE}`}
            // On a page that runs from right to left the text would end where it has to begin.
            className="glowyx block size-full fill-current [direction:ltr]"
          >
            {words &&
              ring({
                text: words,
                separator: separator.replace(/\s+/g, " "),
                repeat,
                width,
                inside: reading === "inside",
                id,
              })}
          </svg>
        </span>
        {Children.toArray(children).length > 0 && (
          <span
            data-text-ring-middle=""
            className="glowyx relative flex size-3/5 items-center justify-center rounded-full font-normal normal-case [&>*:not(svg)]:pointer-events-auto [&>img]:size-full [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-2/5"
          >
            <span
              aria-hidden="true"
              className="glowyx pointer-events-none absolute inset-0 -z-10 rounded-full forced-colors:hidden print:hidden"
              style={{
                backgroundImage: `radial-gradient(closest-side,color-mix(in oklab,${cobalt} 20%,transparent),transparent)`,
              }}
            />
            {children}
          </span>
        )}
        {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
        <style {...{ href: "glowyx-text-ring", precedence: "default" }}>{styles}</style>
      </>
    ),
  };

  return useRender({
    defaultTagName: "div",
    render,
    ref: [forwardedRef, ref],
    props: mergeProps<"div">(props, own),
  });
});
