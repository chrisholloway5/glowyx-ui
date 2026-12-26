"use client";

import { cn } from "cn";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

// Physical sides: left-[calc(…)]. The letters are placed by where their ink begins, whichever way they are read.

/** In ems: from where to where the letters have ink, without the empty edge that each one brings. */
interface Ink {
  /** How far the first one stands from the left edge of its box. */
  left: number;
  width: number;
  /** How far they go below their line. Negative: a tenth of a capital is cut off there. */
  below: number;
}

/** How wide letters are: an i, an M, a Chinese letter, a capital, all others. A little too wide, never too narrow. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.33],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.92],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.72],
  [/./su, 0.59],
];
/** These stand on a line, and stay readable when a little of their feet is cut off. Others have dots there, or a stroke. */
const standing = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\s]*$/u;
const leftwards = /^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
const square = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

const CUT = -0.073;

/** What a server can know of a name: about as wide as its letters are. */
const guess = (name: string): Ink => ({
  left: 0.04,
  width: Array.from(name).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  ),
  below: standing.test(name) ? CUT : square.test(name) ? 0.14 : 0.4,
});

/** The same as it really is, in the font that is there now. `null` for letters that aren't shown. */
function inkOf(box: HTMLElement, name: string): Ink | null {
  const style = getComputedStyle(box);
  const size = Number.parseFloat(style.fontSize);
  const width = Number.parseFloat(style.width);
  const pen = box.ownerDocument.createElement("canvas").getContext("2d");
  if (!(size > 0 && width > 0) || !pen) return null;
  const large = 200;
  pen.font = `${style.fontStyle} ${style.fontWeight} ${large}px ${style.fontFamily}`;
  pen.textAlign = "left";
  const drawn = pen.measureText(name);
  if (drawn.actualBoundingBoxLeft === undefined) return null;
  // The last letter's spacing is part of the box: at its right, or at its left where it is read that way.
  const spacing = (Number.parseFloat(style.letterSpacing) || 0) / size;
  const left = -drawn.actualBoundingBoxLeft / large + (style.direction === "rtl" ? spacing : 0);
  const right = (drawn.width - drawn.actualBoundingBoxRight) / large;
  return {
    left,
    width: width / size - spacing - left - right + (style.direction === "rtl" ? spacing : 0),
    below: standing.test(name) ? CUT : drawn.actualBoundingBoxDescent / large + 0.02,
  };
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One name on one line, from edge to edge of its container. */
function Letters({ name, className }: { name: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [measured, setMeasured] = useState<{ name: string; ink: Ink } | null>(null);
  const ink = measured?.name === name ? measured.ink : guess(name);

  useBeforePaint(() => {
    const element = box.current;
    if (!element) return;
    const look = () => {
      const next = inkOf(element, name);
      if (!next) return;
      setMeasured((last) =>
        last?.name === name && Math.abs(last.ink.width - next.width) < 0.002
          ? last
          : { name, ink: next },
      );
    };
    look();
    if (typeof ResizeObserver === "undefined") return;
    // Their width changes when another font arrives, and when they are shown at last.
    const sizes = new ResizeObserver(look);
    sizes.observe(element);
    return () => sizes.disconnect();
  }, [name]);

  return (
    <span
      ref={box}
      // Drawn as a picture is: letters this faint are no text to read, and aren't taken for it.
      data-name={name}
      dir={leftwards.test(name) ? "rtl" : "ltr"}
      style={
        {
          "--left": ink.left.toFixed(4),
          "--ink": ink.width.toFixed(4),
          "--below": ink.below.toFixed(4),
        } as CSSProperties
      }
      className={cn(
        "absolute flex w-max items-baseline whitespace-pre leading-[0] before:content-[attr(data-name)]",
        "text-[length:calc(98.5cqi/var(--ink))]",
        // Their ink begins at the edge.
        "bottom-[calc(var(--below)*1em)] left-[calc(0.75cqi-var(--left)*1em)]",
        className,
      )}
    >
      {/* The line has no height, so this alone says where it is: its foot stands on the letters' own line, in any font. */}
      <span className="h-[1em] w-0 shrink-0" />
    </span>
  );
}

/** How high the box of the letters is, as a share of its width, with room for a font that is narrower than ours. */
function heightOf(name: string): string {
  const hasMarksOnTop = /\p{Lu}\p{M}/u.test(name.normalize("NFD"));
  const above = hasMarksOnTop || !standing.test(name) ? 0.95 : 0.74;
  const { width, below } = guess(name);
  return ((above * 1.14 + below) / width).toFixed(4);
}

export interface WordmarkProps {
  name: string;
  /** Stands in its place on a phone. */
  short?: string | undefined;
  look?: "filled" | "outline" | undefined;
  /** The page lifts off the letters, which stand still behind it. */
  reveals?: boolean | undefined;
}

/**
 * A name as wide as the page, cut by its lower edge. Its room comes from the letters alone and is there before
 * any script or font, so the end of the page never moves. The name is hidden from screen readers: say it once
 * above, in the logo.
 */
export function Wordmark({ name, short = name, look = "filled", reveals = true }: WordmarkProps) {
  const isShorter = short !== name;
  const ink = cn(
    "font-[family-name:var(--font-heading,inherit)] font-[number:var(--glowyx-heading-weight,650)] tracking-[calc(-0.045em*var(--glowyx-text-tracking,1))]",
    look === "filled"
      ? "text-[color-mix(in_oklab,var(--foreground)_14%,var(--glowyx-section-ground))]"
      : // The stroke lies behind the letters, whose parts overlap in many fonts.
        "text-(--glowyx-section-ground) [-webkit-text-stroke:max(2px,0.012em)_color-mix(in_oklab,var(--foreground)_40%,var(--glowyx-section-ground))] [paint-order:stroke_fill]",
    "forced-colors:text-[Canvas] forced-colors:[-webkit-text-stroke:2px_CanvasText] forced-colors:[paint-order:stroke_fill]",
  );
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none [container:name/inline-size] print:hidden"
    >
      <div
        style={{ "--long": heightOf(name), "--short": heightOf(short) } as CSSProperties}
        className={cn(
          "[--high:calc(98.5cqi*var(--long))] @max-2xl/name:[--high:calc(98.5cqi*var(--short))]",
          // Twice as high, with the upper half cut off: so much way has what sticks to the window's foot.
          reveals &&
            "motion-safe:-mt-(--high) motion-safe:pt-(--high) motion-safe:[clip-path:inset(var(--high)_0_0)]",
        )}
      >
        <div
          className={cn(
            "relative h-(--high) overflow-clip",
            reveals && "motion-safe:sticky motion-safe:bottom-0",
          )}
        >
          <Letters name={name} className={cn(ink, isShorter && "@max-2xl/name:hidden")} />
          {isShorter && <Letters name={short} className={cn(ink, "@2xl/name:hidden")} />}
        </div>
      </div>
    </div>
  );
}
