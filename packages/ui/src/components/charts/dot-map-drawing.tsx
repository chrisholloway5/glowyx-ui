"use client";

import { cn } from "cn";
import { type ReactElement, useId } from "react";
import type { Point } from "../../lib/chart-utils.js";
import type { MapArc } from "../../lib/dot-map-math.js";
import type { LandDots } from "../../lib/land-dots.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

const slot = "dot-map";

/** A marked place, and where it is drawn in units of the map. */
export interface DotMapMark extends Point {
  id: string;
  tone?: Tone | undefined;
}

export interface DotMapLine {
  from: string;
  to: string;
  arcs: readonly MapArc[];
}

export interface DotMapDrawingProps {
  width: number;
  height: number;
  dots: LandDots;
  marks: readonly DotMapMark[];
  lines: readonly DotMapLine[];
  size: "sm" | "md" | "lg";
  /** The id of the mark one is on, and of the picked one. */
  active?: string | undefined;
  picked?: string | null | undefined;
  /** Whether the picked mark sends out a few rings. */
  pulse?: boolean | undefined;
}

const markSizes = { sm: "size-2", md: "size-2.5", lg: "size-3" } as const;
const lineWidths = { sm: 1, md: 1.25, lg: 1.5 } as const;

/** The land, the arcs and the marks of a Dot Map. It fills the box around it, whose shape is `width` to `height`. */
export function DotMapDrawing({
  width,
  height,
  dots: { land, near },
  marks,
  lines,
  size,
  active,
  picked,
  pulse = false,
}: DotMapDrawingProps): ReactElement {
  const id = useId();
  const arcs = lines.flatMap(({ from, to, arcs }) =>
    arcs.map((arc) => ({ ...arc, ends: [from, to] })),
  );
  const meant = active ?? picked;
  // The arcs of the place one is on, when it has any: the others step back.
  const own = arcs.some(({ ends }) => ends.includes(meant ?? ""));
  return (
    <>
      <svg
        data-slot={`${slot}-svg`}
        aria-hidden="true"
        viewBox={`0 0 ${width} ${height}`}
        className="pointer-events-none absolute inset-0 size-full overflow-hidden"
      >
        <path
          data-slot={`${slot}-land`}
          {...land}
          className="text-muted-foreground/30 forced-colors:text-[GrayText] forced-colors:opacity-50"
        />
        {near.d ? (
          <path
            data-slot={`${slot}-near`}
            {...near}
            className="text-primary/65 forced-colors:text-[Highlight]"
          />
        ) : null}
        {arcs.map(({ d, from, to, ends }, i) => (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: two arcs may join the same places
            key={i}
            data-slot={`${slot}-arc`}
            className={cn(
              "text-primary transition-opacity duration-150 motion-reduce:transition-none forced-colors:text-[CanvasText]",
              own && !ends.includes(meant ?? "") && "opacity-25",
            )}
          >
            <linearGradient
              id={`${id}-${i}`}
              gradientUnits="userSpaceOnUse"
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
            >
              <stop stopColor="currentColor" stopOpacity="0.15" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.9" />
            </linearGradient>
            <path
              data-slot={`${slot}-line`}
              d={d}
              fill="none"
              stroke={`url(#${id}-${i})`}
              strokeWidth={lineWidths[size]}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>
      {marks.map(({ id, x, y, tone = "brand" }) => (
        <span
          key={id}
          data-slot={`${slot}-point`}
          data-id={id}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2",
            markSizes[size],
            toneRing[tone],
            // The one that is meant lies on top of its neighbours.
            id === active ? "z-3" : id === picked && "z-2",
          )}
          style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }}
        >
          {pulse && id === picked ? (
            <span
              data-slot={`${slot}-pulse`}
              className="absolute inset-0 animate-ping rounded-full bg-(--glowyx-tone) [animation-duration:1.4s] [animation-iteration-count:3] motion-reduce:hidden print:hidden"
            />
          ) : null}
          <span
            data-slot={`${slot}-dot`}
            className={cn(
              "absolute -inset-0.5 rounded-full border-2 border-card bg-(--glowyx-tone) shadow-[0_0_12px_2px_color-mix(in_oklab,var(--glowyx-tone)_calc(65%_*_var(--glow-dark,0)),transparent)] [print-color-adjust:exact] forced-colors:border-[Canvas] forced-colors:bg-[CanvasText]",
              id === picked &&
                "outline-2 outline-(--glowyx-tone) forced-colors:outline-[Highlight]",
              id === active && "outline-2 outline-foreground",
            )}
          />
        </span>
      ))}
    </>
  );
}
