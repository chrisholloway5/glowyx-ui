"use client";

import { cn } from "cn";
import { type CSSProperties, useMemo } from "react";
import { seriesStyle } from "../../lib/chart-marks.js";
import { colorOf, round } from "../../lib/chart-utils.js";
import { vennRegions } from "../../lib/venn-circles.js";
import type { VennPlace, VennPlot as VennPlotLayout } from "../../lib/venn-labels.js";
import type { VennMask } from "../../lib/venn-sets.js";

// Physical sides: -translate-1/2. A text stands on the middle of its place, which is the same on every page.

export interface VennPlotProps {
  slot: string;
  layout: VennPlotLayout;
  /** The size that the layout was made for, in pixels. */
  width: number;
  height: number;
  names: readonly string[];
  /** A colour for each set. */
  colors: readonly string[];
  parts: readonly { mask: VennMask; texts: readonly (readonly string[])[] }[];
  active: VennMask | undefined;
  picked: VennMask | undefined;
}

/** How much of the colour a part has that lies in so many sets. */
const strengths = [0, 18, 32, 46];

/** The fill of a part: its sets' colours in equal shares, and nothing see-through, so that no order matters. */
function fillOf(mask: VennMask, colors: readonly string[]): string {
  const own = colors.filter((_, i) => mask & (1 << i));
  const mixed = own.reduce(
    (all, color, i) =>
      i === 0 ? color : `color-mix(in oklab, ${color} ${round(100 / (i + 1))}%, ${all})`,
    "",
  );
  return `color-mix(in oklab, ${mixed} ${strengths[own.length]}%, var(--card, Canvas))`;
}

const outlines = "fill-none [stroke-linejoin:round] [vector-effect:non-scaling-stroke]";

/** The circles of a Venn diagram with their names and what is written in their parts. */
export function VennPlot({
  slot,
  layout,
  width,
  height,
  names,
  colors,
  parts,
  active,
  picked,
}: VennPlotProps) {
  const regions = useMemo(() => vennRegions(layout.circles), [layout]);
  const percent = ({ x, y }: { x: number; y: number }): CSSProperties => ({
    left: `${round((x / width) * 100)}%`,
    top: `${round((y / height) * 100)}%`,
  });
  const lines = [
    ...layout.names.map(({ line }) => line),
    ...layout.parts.map(({ text }) => text?.line),
  ];
  const outline = (mask: VennMask | undefined, name: string, look: string) =>
    mask !== undefined && regions.has(mask) ? (
      <path
        data-slot={`${slot}-${name}`}
        d={regions.get(mask)?.path}
        className={cn(outlines, look)}
        strokeWidth={3}
      />
    ) : null;
  const isIn = (set: number) => active === undefined || (active & (1 << set)) !== 0;
  const place = ({ x, y, width: wide }: VennPlace): CSSProperties => ({
    ...percent({ x, y }),
    maxWidth: `${round((wide / width) * 100)}%`,
  });

  return (
    <>
      <svg
        aria-hidden="true"
        data-slot={`${slot}-drawing`}
        viewBox={`0 0 ${round(width)} ${round(height)}`}
        className="pointer-events-none absolute inset-0 size-full overflow-visible [print-color-adjust:exact]"
      >
        {[...regions].map(([mask, { path }]) => (
          <path
            key={mask}
            data-slot={`${slot}-part`}
            data-part={mask}
            d={path}
            className={cn(
              "fill-(--chart-color) transition-opacity duration-150 motion-reduce:transition-none forced-colors:fill-[Canvas]",
              active !== undefined && active !== mask && "opacity-40",
            )}
            style={colorOf(fillOf(mask, colors))}
          />
        ))}
        {layout.circles.map(({ x, y, r }, i) => {
          const { dash, cap } = seriesStyle(i);
          return r > 0 ? (
            <circle
              // biome-ignore lint/suspicious/noArrayIndexKey: a circle is its set's place
              key={i}
              data-slot={`${slot}-circle`}
              cx={round(x)}
              cy={round(y)}
              r={round(r)}
              strokeWidth={2}
              strokeDasharray={dash || undefined}
              strokeLinecap={cap}
              className="fill-none stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
              style={colorOf(colors[i] as string)}
            />
          ) : null;
        })}
        {outline(picked, "picked", "stroke-primary forced-colors:stroke-[Highlight]")}
        {outline(active, "active", "stroke-foreground forced-colors:stroke-[CanvasText]")}
        {lines.map((line, i) =>
          line ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: a line belongs to the text in its place
            <g key={i}>
              <line
                data-slot={`${slot}-line`}
                x1={round(line.x)}
                y1={round(line.y)}
                x2={round(line.toX)}
                y2={round(line.toY)}
                className="stroke-muted-foreground [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
              />
              <circle
                data-slot={`${slot}-line-end`}
                cx={round(line.toX)}
                cy={round(line.toY)}
                r={2}
                className="fill-muted-foreground forced-colors:fill-[CanvasText]"
              />
            </g>
          ) : null,
        )}
      </svg>
      {layout.names.map((name, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a name is its set's place
          key={i}
          data-slot={`${slot}-name`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -translate-1/2 truncate font-medium text-sm transition-colors @max-[20rem]:text-xs motion-reduce:transition-none",
            isIn(i) ? "text-foreground" : "text-muted-foreground",
          )}
          style={place(name)}
        >
          <bdi>{names[i]}</bdi>
        </span>
      ))}
      {layout.parts.map(({ text }, i) => {
        const part = parts[i];
        const words = text && part?.texts[text.choice];
        return words ? (
          <span
            key={part.mask}
            data-slot={`${slot}-text`}
            data-part={part.mask}
            aria-hidden="true"
            className="pointer-events-none absolute w-max -translate-1/2 whitespace-nowrap text-center text-foreground text-sm tabular-nums @max-[20rem]:text-xs"
            style={percent(text)}
          >
            {words.map((word) => (
              <bdi key={word} className="block" data-slot={`${slot}-word`}>
                {word}
              </bdi>
            ))}
          </span>
        ) : null;
      })}
    </>
  );
}
