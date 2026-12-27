"use client";

import { cn } from "cn";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

// Physical sides: left-[calc(0.75cqi-var(--left)*1em)]. The letters are placed by where their ink begins, whichever way they are read.

/** In ems: from where to where the letters have ink, without the empty edge that each one brings. */
interface Ink {
  /** How far the first one stands from the left edge of its box. */
  left: number;
  width: number;
  /** How far the highest one goes above their line. */
  above: number;
  /** How far they are shown below their line. Negative: a tenth of a capital is cut off there. */
  below: number;
}

/** How wide letters are: an i, an M, a Chinese letter, a capital, all others. A little too wide, never too narrow. */
const letters: readonly [RegExp, number][] = [
  [/[\s.,:;'’!|()ijlfrtIїі]/, 0.33],
  [/[mwMW@&ШЩЖЮЫФМшщжюыфмώω]/, 0.92],
  [/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/, 1.02],
  [/\p{Lu}/u, 0.72],
  [/^/, 0.59],
];
/** These stand on a line, and stay readable when a little of their feet is cut off. Others have dots there, or a stroke. */
const standing = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}\p{P}\p{S}\s]*$/u;
const leftwards = /^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;
const square = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Letters that go below the line, and marks that hang there. Cut at their feet, a y is a v and a g is an a. */
const hanging = /[gjpqyQþŋруфцщдβγζημξρφχψς,;()@]|[\u0323-\u0328\u0331]/;

const CUT = -0.073;
/** What is cut off where something hangs below the line. */
const HANGING_CUT = 0.06;

/** What a server can know of a name: about as wide and as high as its letters are. */
const guess = (name: string): Ink => ({
  left: 0.04,
  width: Array.from(name).reduce(
    (sum, letter) => sum + (letters.find(([kind]) => kind.test(letter))?.[1] ?? 0),
    0,
  ),
  above: !standing.test(name) || /\p{Lu}\p{M}/u.test(name.normalize("NFD")) ? 0.95 : 0.74,
  below: standing.test(name)
    ? hanging.test(name.normalize("NFD"))
      ? 0.21 - HANGING_CUT
      : CUT
    : square.test(name)
      ? 0.14
      : 0.4,
});

/**
 * How much empty edge a name has at its left and right, in ems. A canvas should say so, but Safari's says
 * nothing of ink that begins after the edge: there the name is drawn and looked at.
 */
function edgesOf(pen: CanvasRenderingContext2D, name: string, size: number): [number, number] {
  const drawn = pen.measureText(name);
  const left = -drawn.actualBoundingBoxLeft;
  const right = drawn.width - drawn.actualBoundingBoxRight;
  // Safari may know the one side, where ink goes over the edge, and be silent on the other.
  const [knowsLeft, knowsRight] = [Math.abs(left) > 0.01, Math.abs(right) > 0.01];
  if (knowsLeft && knowsRight) return [left / size, right / size];
  const { canvas, font } = pen;
  const width = Math.ceil(drawn.width);
  canvas.width = width;
  canvas.height = size * 2;
  // A canvas of another size has forgotten it.
  pen.font = font;
  pen.fillText(name, 0, size * 1.4);
  const { data } = pen.getImageData(0, 0, width, canvas.height);
  let [first, last] = [width, 0];
  for (let index = 3; index < data.length; index += 4) {
    if ((data[index] ?? 0) < 128) continue;
    const x = ((index - 3) / 4) % width;
    first = Math.min(first, x);
    last = Math.max(last, x + 1);
  }
  const [seenLeft, seenRight] = first < last ? [first, drawn.width - last] : [0, 0];
  return [(knowsLeft ? left : seenLeft) / size, (knowsRight ? right : seenRight) / size];
}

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
  const below = drawn.actualBoundingBoxDescent / large;
  const [start, end] = edgesOf(pen, name, large);
  return {
    left: start + (style.direction === "rtl" ? spacing : 0),
    width: width / size - spacing - start - end,
    above: drawn.actualBoundingBoxAscent / large + 0.04,
    // Round letters go a hair below their line, which is no hanging.
    below: !standing.test(name) ? below + 0.02 : below > 0.08 ? below - HANGING_CUT : CUT,
  };
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** How a name is drawn, as it was guessed at first and then as it is. The ref goes on its box. */
function useInk(name: string) {
  const box = useRef<HTMLSpanElement>(null);
  const [measured, setMeasured] = useState<{ name: string; ink: Ink } | null>(null);

  useBeforePaint(() => {
    const element = box.current;
    if (!element) return;
    let known = 0;
    const look = () => {
      const { fontSize, width } = getComputedStyle(element);
      const share = Number.parseFloat(width) / Number.parseFloat(fontSize);
      // The same letters in another size.
      if (!(share > 0) || Math.abs(share - known) < 0.002) return;
      known = share;
      const ink = inkOf(element, name);
      if (ink) setMeasured({ name, ink });
    };
    look();
    if (typeof ResizeObserver === "undefined") return;
    // Their width changes when another font arrives, and when they are shown at last.
    const sizes = new ResizeObserver(look);
    sizes.observe(element);
    return () => sizes.disconnect();
  }, [name]);

  const guessed = guess(name);
  const ink = measured?.name === name ? measured.ink : guessed;
  /** Of the box, as a share of its width. */
  const height = Math.max(
    // With room for other fonts, so that the end of the page stays where it is when one arrives.
    ((guessed.above + guessed.below) * 1.2) / guessed.width,
    // One that is much narrower needs more.
    (ink.above + ink.below) / ink.width,
  );
  return { box, ink, height: height.toFixed(4) };
}

/** One name on one line, from edge to edge of its container. */
function Letters({
  name,
  drawn: { box, ink },
  className,
}: {
  name: string;
  drawn: ReturnType<typeof useInk>;
  className?: string;
}) {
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
        "absolute flex w-max items-baseline whitespace-pre before:content-[attr(data-name)]",
        // In this order: a size of text takes the line height before it away.
        "text-[length:calc(98.5cqi/var(--ink))] leading-[0]",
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

export interface WordmarkProps {
  name: string;
  /** Stands in its place on a phone. */
  short?: string | undefined;
  look?: "filled" | "outline" | undefined;
  /** The page lifts off the letters, which stand still behind it. */
  reveals?: boolean | undefined;
}

/**
 * A name as wide as the page, cut a little by its lower edge. Its room is worked out from the letters and is
 * there before any script or font, so the end of the page stays where it is; only a font with very narrow
 * letters gets more. The name is hidden from screen readers: say it once above, in the logo.
 */
export function Wordmark({ name, short = name, look = "filled", reveals = true }: WordmarkProps) {
  const isShorter = short !== name;
  const long = useInk(name);
  const other = useInk(isShorter ? short : "");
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
        style={
          { "--long": long.height, "--short": (isShorter ? other : long).height } as CSSProperties
        }
        className={cn(
          // Two pixels more, as browsers put a line of letters on a whole one.
          "[--high:calc(98.5cqi*var(--long)+2px)] @max-2xl/name:[--high:calc(98.5cqi*var(--short)+2px)]",
          // Twice as high, with the upper half cut off: so much way has what sticks to the window's foot. A
          // padding would be no way for it.
          reveals &&
            "motion-safe:-mt-(--high) motion-safe:[clip-path:inset(var(--high)_0_0)] motion-safe:before:block motion-safe:before:h-(--high)",
        )}
      >
        <div
          className={cn(
            "relative h-(--high) overflow-clip",
            reveals && "motion-safe:sticky motion-safe:bottom-0",
          )}
        >
          <Letters
            name={name}
            drawn={long}
            className={cn(ink, isShorter && "@max-2xl/name:hidden")}
          />
          {isShorter && (
            <Letters name={short} drawn={other} className={cn(ink, "@2xl/name:hidden")} />
          )}
        </div>
      </div>
    </div>
  );
}
