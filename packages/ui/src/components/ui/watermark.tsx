"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useEffect, useId, useRef, useState } from "react";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export interface WatermarkOwnProps {
  /** The word that repeats, or up to three lines. An empty one draws nothing. */
  text?: string | readonly string[] | undefined;
  /** The address of a picture, which stands above the text or in its place. A data URL works too. */
  image?: string | undefined;
  /** What a screen reader says before the content. Default: the text, its lines parted by commas. */
  label?: string | undefined;
  /** How far the marks lean, in degrees. Less than 0 goes up to the right. Default `-22`. */
  angle?: number | undefined;
  /** The room between the marks. Default `"md"`. */
  gap?: "sm" | "md" | "lg" | undefined;
  /** Letters of 14, 18 or 24px, which grow with the page's text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** How dark the marks are, from `0.04` to `0.2`. Dark mode adds a quarter. Default `0.08`. */
  strength?: number | undefined;
  /** Default `"default"`, the colour of text. */
  tone?: "default" | "brand" | "error" | undefined;
  /**
   * Whether the marks lie over the content or behind it, where what has a background of its own covers
   * them. Default `"over"`.
   */
  layer?: "over" | "under" | undefined;
  /** Whether they are printed. `"only"` shows them on paper and not on the screen. Default `true`. */
  print?: boolean | "only" | undefined;
}

export interface WatermarkProps extends WatermarkOwnProps, PartProps<"div"> {}

const sizes = { sm: "text-sm", md: "text-lg", lg: "text-2xl" };
const tones = {
  // From dark mode the letters would be white on white paper.
  default: "text-foreground print:text-[black]",
  brand: "text-primary",
  error: "text-destructive",
};
/** Between two marks of a row, and between two rows, in letter heights. */
const gaps = { sm: [2, 1.6], md: [4, 3.2], lg: [8, 6.4] } as const;

const LINE = 1.3;
const PICTURE = 3;

/** About how wide a line is, in letter heights. Rather too much than too little: marks must not touch. */
function widthOf(line: string): number {
  let width = 0;
  for (const letter of line) {
    if ((letter.codePointAt(0) ?? 0) > 0x2e7f) width += 1.05;
    else width += /[\p{Lu}mw@%&]/u.test(letter) ? 0.78 : 0.62;
  }
  return width;
}

/** In em, so that all of it grows with the letters. Rounded, or a server and a browser could differ. */
const em = (value: number) => `${Math.round(value * 1000) / 1000}em`;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string) {
  try {
    if (process.env.NODE_ENV !== "production") console.warn(`Glowyx UI: ${message}`);
  } catch {
    // Without a bundler there is no `process`.
  }
}

/**
 * Repeats a word such as Draft faintly over what it holds. It tells people what they are looking at. It
 * doesn't protect anything: whoever can open the page can take it away.
 *
 * It is as high as its content. For content that scrolls, put it into the box that scrolls.
 */
export const Watermark = forwardRef<HTMLElement, WatermarkProps>(function Watermark(
  {
    text = "",
    image,
    label,
    angle = -22,
    gap = "md",
    size = "md",
    strength = 0.08,
    tone = "default",
    layer = "over",
    print = true,
    children,
    ...props
  },
  forwardedRef,
) {
  const lines = (typeof text === "string" ? [text] : text)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);
  const words = lines.join("\n");
  const id = `glowyx-watermark-${useId().replace(/\W/g, "")}`;
  const root = useRef<HTMLElement>(null);
  const marks = useRef<SVGSVGElement>(null);
  const [measured, setMeasured] = useState({ words, width: 0 });

  const estimate = Math.max(image ? PICTURE : 0, ...lines.map(widthOf));
  const width = Math.max(estimate, measured.words === words ? measured.width : 0);

  // The estimate holds for nearly every font. Only a wider one draws again, or a page would move its
  // marks each time it wakes up.
  useEffect(() => {
    const svg = marks.current;
    if (!svg || !words) return;
    let gone = false;
    const measure = () => {
      if (gone) return;
      const letters = Number.parseFloat(getComputedStyle(svg).fontSize) || 16;
      let widest = 0;
      for (const line of svg.querySelectorAll("text")) {
        widest = Math.max(widest, (line.getComputedTextLength?.() ?? 0) / letters);
      }
      if (widest > estimate) setMeasured({ words, width: widest });
    };
    measure();
    // A font of the page's own may come later.
    svg.ownerDocument.fonts?.ready.then(measure);
    return () => {
      gone = true;
    };
  }, [words, estimate]);

  const tooStrong = strength > 0.12 && layer === "over";
  useEffect(() => {
    if (tooStrong) {
      warn(
        'a Watermark with a strength above 0.12 makes the text under it hard to read. Lower it, or use layer="under".',
      );
    }
    if (root.current && /auto|scroll/.test(getComputedStyle(root.current).overflowY)) {
      warn(
        "a Watermark that scrolls itself marks only its first screen. Put it into the box that scrolls.",
      );
    }
  }, [tooStrong]);

  const [between, below] = gaps[gap];
  const cell = width + between;
  const picture = image ? PICTURE : 0;
  const block = picture + lines.length * LINE;
  const row = block + below;
  // Every other row is shifted by half, so that the marks don't stand in columns. Its marks lie across
  // the edge of the tile, so each half is drawn at its side.
  const places = [
    [cell / 2, row / 2],
    [0, row * 1.5],
    [cell, row * 1.5],
  ] as const;

  const drawn = (words || image) && (
    <svg
      ref={marks}
      aria-hidden="true"
      data-slot="watermark-marks"
      className={cn(
        // The letters have an edge in the page's colour, which only shows over a picture or a dark part.
        "stroke-background print:stroke-[white] [paint-order:stroke] [stroke-width:0.08em]",
        "pointer-events-none absolute inset-0 size-full select-none rounded-[inherit] font-medium tracking-[0.04em] [print-color-adjust:exact] forced-colors:hidden",
        sizes[size],
        tones[tone],
        layer === "over" ? "z-1" : "-z-1",
        print === false && "print:hidden",
        print === "only" && "hidden print:block",
      )}
      style={{
        opacity: `calc(${Math.min(0.2, Math.max(0.04, strength))} * (1 + 0.25 * var(--glow-dark, 0)))`,
      }}
    >
      <defs>
        <pattern
          id={id}
          patternUnits="userSpaceOnUse"
          width={em(cell)}
          height={em(row * 2)}
          patternTransform={`rotate(${angle})`}
        >
          {places.map(([x, y]) => (
            <g key={x}>
              {image && (
                <image
                  href={image}
                  x={em(x - PICTURE / 2)}
                  y={em(y - block / 2)}
                  width={em(PICTURE)}
                  // A little less, so that a word below stands clear of it.
                  height={em(PICTURE - 0.4)}
                />
              )}
              {lines.map((line, index) => (
                <text
                  // biome-ignore lint/suspicious/noArrayIndexKey: two lines may say the same
                  key={index}
                  x={em(x)}
                  // The last part puts the middle of the letters, not their foot, in the middle of the line.
                  y={em(y - block / 2 + picture + (index + 0.5) * LINE + 0.35)}
                  textAnchor="middle"
                  fill="currentColor"
                >
                  {line}
                </text>
              ))}
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" stroke="none" fill={`url(#${id})`} />
    </svg>
  );
  const said = print === "only" ? "" : (label ?? lines.join(", "));

  return usePart(
    "div",
    "watermark",
    "relative isolate",
    {
      ...props,
      children: (
        <>
          {drawn && said && (
            // Forced colours show it as a line at the top, in place of the marks.
            <span
              data-slot="watermark-label"
              className="sr-only select-none forced-colors:not-sr-only forced-colors:block! forced-colors:font-medium"
            >
              {said}
            </span>
          )}
          {children}
          {drawn}
        </>
      ),
    },
    useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>),
  );
});
