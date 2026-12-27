"use client";

import { type CSSProperties, forwardRef, useEffect, useRef, useState } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { Status } from "../../lib/status-styles.js";
import { toneRing } from "../../lib/tone-styles.js";

type Result = Exclude<Status, "default">;

export interface ResultMarkOwnProps {
  /** How it ended, which sets the mark and the colour. Default `"success"`. */
  result?: Result | undefined;
  /** A fine ring, a filled disc, or a filled seal with a scalloped edge. Default `"ring"`. */
  variant?: "ring" | "solid" | "seal" | undefined;
  /** 48, 72 or 112px, which grow with the text. The halo comes on top. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Draws itself once when it appears, and each new result after that. Default `true`. */
  animated?: boolean | undefined;
  /**
   * Called once for each result as soon as its mark stands: about 650 ms after it appeared, or right
   * after mounting when nothing moves or the drawing ended before the script came.
   */
  onDrawn?: (() => void) | undefined;
  /** The soft light behind it, which takes no room. Default `true`. */
  halo?: boolean | undefined;
  /** What it says, for one that stands alone. Without it, screen readers pass over it. */
  label?: string | undefined;
}

export type ResultMarkProps = ResultMarkOwnProps & Omit<PartProps<"span">, "children">;

/*
 * All shapes lie on a grid of 72 by 72. Everything moves by a CSS transition from its
 * `@starting-style`: it plays once when an element appears, also on a server's page before any script,
 * and a browser that doesn't know it shows the finished mark.
 */

/** A line of a mark: its path, when it begins and how long it takes, in ms. A dot isn't drawn, it appears. */
interface Stroke {
  d: string;
  at: number;
  ms: number;
  dot?: true | undefined;
}

/** The tick's corner is lower and its long arm longer than in a small icon, or it looks lifted. */
const marks: Record<Result, readonly Stroke[]> = {
  success: [{ d: "M22 37.5 32 47.5 51 26.5", at: 0, ms: 200 }],
  error: [
    { d: "M25.5 25.5 46.5 46.5", at: 0, ms: 110 },
    { d: "M46.5 25.5 25.5 46.5", at: 90, ms: 110 },
  ],
  warning: [
    { d: "M36 21V39.5", at: 0, ms: 130 },
    { d: "M36 51h.01", at: 120, ms: 80, dot: true },
  ],
  info: [
    { d: "M36 21h.01", at: 0, ms: 80, dot: true },
    { d: "M36 32.5V51", at: 70, ms: 130 },
  ],
};

/** Twelve arcs between points 33.2 from the middle, each reaching 35.9. */
const seal =
  "M27.41 3.93A11.55 11.55 0 0 1 44.59 3.93 11.55 11.55 0 0 1 59.48 12.52 11.55 11.55 0 0 1 68.07 27.41 11.55 11.55 0 0 1 68.07 44.59 11.55 11.55 0 0 1 59.48 59.48 11.55 11.55 0 0 1 44.59 68.07 11.55 11.55 0 0 1 27.41 68.07 11.55 11.55 0 0 1 12.52 59.48 11.55 11.55 0 0 1 3.93 44.59 11.55 11.55 0 0 1 3.93 27.41 11.55 11.55 0 0 1 12.52 12.52 11.55 11.55 0 0 1 27.41 3.93Z";

const sizeClasses = {
  sm: "size-(--glowyx-result-mark-size,--spacing(12))",
  md: "size-(--glowyx-result-mark-size,--spacing(18))",
  lg: "size-(--glowyx-result-mark-size,--spacing(28))",
};

/** The width of the mark's lines, on the grid. The ring's is half of it. */
const lineWidths = { sm: 6, md: 6, lg: 4.5 };

/** The halo is a tint and a shadow of the same colour: a shadow never makes a page scroll. */
const haloSizes = {
  sm: "shadow-[0_0_0.5rem_0.25rem_var(--glowyx-result-mark-halo)]",
  md: "shadow-[0_0_0.75rem_0.375rem_var(--glowyx-result-mark-halo)]",
  lg: "shadow-[0_0_1.25rem_0.625rem_var(--glowyx-result-mark-halo)]",
};

const ownLight =
  "[--glowyx-result-mark-halo:color-mix(in_oklab,currentColor_calc(12%_+_10%_*_var(--glow-dark,0)),transparent)]";
/** A warning's is yellow itself: a tint of the ring's darker amber looks like dirt in light mode. */
const haloColors: Record<Result, string> = {
  success: ownLight,
  error: ownLight,
  warning:
    "[--glowyx-result-mark-halo:color-mix(in_oklab,--theme(--color-warning)_calc(26%_-_4%_*_var(--glow-dark,0)),transparent)]",
  info: ownLight,
};

/** The ring's amber is too pale for a sign on yellow. The other marks have the ring's colour. */
const inRingClasses: Partial<Record<Result, string>> = {
  warning: "stroke-foreground forced-colors:stroke-current",
};

/** The colours of a filled one: its disc, which is also the root's text colour, and its mark. */
const discClasses: Record<Result, string> = {
  success: "text-success",
  error: "text-destructive",
  warning: "text-warning",
  info: "text-info",
};
const onDiscClasses: Record<Result, string> = {
  success: "stroke-success-foreground forced-colors:stroke-[Canvas]",
  error: "stroke-destructive-foreground forced-colors:stroke-[Canvas]",
  warning: "stroke-warning-foreground forced-colors:stroke-[Canvas]",
  info: "stroke-info-foreground forced-colors:stroke-[Canvas]",
};

/** When the mark begins, after the ring or the disc, in ms. */
const markAt = 350;

const still = "motion-reduce:transition-none";
/** A line that draws itself. It is transparent before, or its round end would show as a dot. */
const drawn = `starting:opacity-0 starting:[stroke-dashoffset:100px] [transition-property:stroke-dashoffset,opacity] ${still}`;

/** A large tick, cross or sign that draws itself for the end of a task. */
export const ResultMark = forwardRef<HTMLElement, ResultMarkProps>(function ResultMark(
  {
    result = "success",
    variant = "ring",
    size = "md",
    animated = true,
    onDrawn,
    halo = true,
    label,
    ...props
  },
  ref,
) {
  const drawing = useRef<SVGSVGElement>(null);
  const latest = useRef(onDrawn);
  // A result that comes later finds the ring closed, so its mark has nothing to wait for.
  const [shown, setShown] = useState({ result, first: true });
  if (shown.result !== result) setShown({ result, first: false });
  const start = shown.first ? markAt : 0;

  useEffect(() => {
    latest.current = onDrawn;
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new result brings a new drawing
  useEffect(() => {
    let gone = false;
    // The parts, not the root: a caller's own animation there may never end.
    const parts = Array.from(drawing.current?.parentElement?.querySelectorAll("*") ?? []);
    const moving = parts.flatMap((part) => part.getAnimations?.() ?? []);
    Promise.allSettled(moving.map(({ finished }) => finished)).then(() => {
      if (!gone) latest.current?.();
    });
    return () => {
      gone = true;
    };
  }, [result]);

  const filled = variant !== "ring";
  const width = lineWidths[size];
  // Or a mark named in the usual way would stay hidden without a word.
  const named = label || props["aria-label"] || props["aria-labelledby"];

  return usePart(
    "span",
    "result-mark",
    [
      "relative isolate inline-block shrink-0 align-middle",
      sizeClasses[size],
      filled ? discClasses[result] : `${toneRing[result]} text-(--glowyx-tone)`,
    ].join(" "),
    {
      ...props,
      children: (
        <>
          {halo && (
            <span
              data-slot="result-mark-halo"
              className={[
                "absolute inset-0 -z-10 rounded-full bg-(--glowyx-result-mark-halo) forced-colors:hidden",
                haloColors[result],
                haloSizes[size],
                animated &&
                  `starting:opacity-0 starting:[scale:0.7] [transition:scale_350ms_ease-out_300ms,opacity_350ms_ease-out_300ms] ${still}`,
              ]
                .filter(Boolean)
                .join(" ")}
            />
          )}
          <svg
            ref={drawing}
            data-slot="result-mark-drawing"
            aria-hidden="true"
            viewBox="0 0 72 72"
            fill="none"
            stroke="currentColor"
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="block size-full"
          >
            {filled ? (
              <path
                data-slot="result-mark-disc"
                d={variant === "seal" ? seal : "M36 0a36 36 0 0 1 0 72 36 36 0 0 1 0-72Z"}
                fill="currentColor"
                stroke="none"
                className={
                  animated
                    ? `origin-center starting:[scale:0] ${variant === "seal" ? "starting:[rotate:-30deg]" : ""} [transition:scale_350ms_ease-out,rotate_350ms_ease-out] ${still}`
                    : undefined
                }
              />
            ) : (
              <path
                data-slot="result-mark-ring"
                d="M36 2a34 34 0 0 1 0 68 34 34 0 0 1 0-68Z"
                pathLength={100}
                strokeWidth={width / 2}
                className={animated ? `[stroke-dasharray:100px] ease-in-out ${drawn}` : undefined}
                style={animated ? timing({ at: 0, ms: 350 }) : undefined}
              />
            )}
            <g
              key={result}
              data-slot="result-mark-lines"
              className={(filled ? onDiscClasses : inRingClasses)[result]}
            >
              {marks[result].map(({ d, at, ms, dot }) => (
                <path
                  key={d}
                  data-slot="result-mark-stroke"
                  d={d}
                  pathLength={dot ? undefined : 100}
                  className={
                    animated
                      ? `${dot ? "" : "[stroke-dasharray:100px]"} ease-out ${drawn}`
                      : undefined
                  }
                  style={animated ? timing({ at: start + at, ms, dot }) : undefined}
                />
              ))}
            </g>
          </svg>
        </>
      ),
    },
    ref,
    {
      "data-result": result,
      "data-variant": variant,
      "data-size": size,
      ...(named ? { role: "img", "aria-label": label || undefined } : { "aria-hidden": true }),
    },
  );
});

function timing({ at, ms, dot }: Pick<Stroke, "at" | "ms" | "dot">): CSSProperties {
  return { transitionDelay: `${at}ms`, transitionDuration: `${ms}ms, ${dot ? ms : 1}ms` };
}
