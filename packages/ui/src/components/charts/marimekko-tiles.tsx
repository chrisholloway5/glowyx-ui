"use client";

import { cn } from "cn";
import type { CSSProperties, RefObject } from "react";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { type ChartSeries, colorOf, round } from "../../lib/chart-utils.js";
import type { MarimekkoPart } from "../../lib/marimekko-layout.js";
import { MarimekkoNames, type MarimekkoNamesProps } from "./marimekko-names.js";

// Physical sides: left-(--at) left-(--from) left-1/2 pr-(--edge). A plot runs from left to right on every page.

export interface MarimekkoTilesProps extends Omit<MarimekkoNamesProps, "active"> {
  series: readonly ChartSeries[];
  /** What is written in a part, where it fits. */
  textAt: ((part: MarimekkoPart) => string) | undefined;
  /** Pixels between two columns. */
  gap: number;
  /** The series that stays while the others fade, or -1. */
  lit: number;
  active: MarimekkoPart | undefined;
  picked: MarimekkoPart | undefined;
}

// CSS lays the columns down, so that a server draws a phone's chart as well. `--turned` tells the arrow keys.
const boxes = {
  vertical: "left-(--at) bottom-(--from) h-(--tall) w-(--wide)",
  horizontal: "top-(--at) left-(--from) h-(--wide) w-(--tall)",
  auto: "left-(--at) bottom-(--from) h-(--tall) w-(--wide) @max-[28rem]:top-(--at) @max-[28rem]:bottom-auto @max-[28rem]:left-(--from) @max-[28rem]:h-(--wide) @max-[28rem]:w-(--tall)",
} as const;
// Half of a gap lies in each of two neighbours, so that it bends no ratio, and never takes more than half of a thin one.
const insets = {
  vertical: "inset-x-[min(var(--gap),25%)] inset-y-[min(1px,25%)]",
  horizontal: "inset-x-[min(1px,25%)] inset-y-[min(var(--gap),25%)]",
  auto: "inset-x-[min(var(--gap),25%)] inset-y-[min(1px,25%)] @max-[28rem]:inset-x-[min(1px,25%)] @max-[28rem]:inset-y-[min(var(--gap),25%)]",
} as const;
const turns = {
  vertical: undefined,
  horizontal: "[--turned:1]",
  auto: "@max-[28rem]:[--turned:1]",
} as const;
// Half of the last number of the scale stands out over the end of the tiles.
const edges = {
  vertical: "pt-(--top) pb-(--bottom)",
  horizontal: "pr-(--edge)",
  auto: "@max-[28rem]:pr-(--edge) @min-[28rem]:pt-(--top) @min-[28rem]:pb-(--bottom)",
} as const;

const percent = (n: number) => `${round(n)}%`;
const boxOf = (at: number, wide: number, from: number, tall: number) =>
  ({
    "--at": percent(at),
    "--wide": percent(wide),
    "--from": percent(from),
    "--tall": percent(tall),
  }) as CSSProperties;

/** The parts of a Marimekko chart with the names and the scale around them. */
export function MarimekkoTiles({
  series,
  textAt,
  gap,
  lit,
  active,
  picked,
  slot,
  way,
  columns,
  ticks,
  below,
  areaRef,
  ...names
}: MarimekkoTilesProps) {
  const partBox = ({ column, from, tall }: MarimekkoPart) => {
    const { at, wide } = columns[column] as (typeof columns)[number];
    return boxOf(at, wide, from, tall);
  };
  const outline = (part: MarimekkoPart | undefined, name: string, look: string) =>
    part ? (
      <span
        data-slot={`${slot}-${name}`}
        className={cn("pointer-events-none absolute z-1 rounded-xs outline-2", boxes[way], look)}
        style={partBox(part)}
      />
    ) : null;

  return (
    <div
      data-slot={`${slot}-body`}
      aria-hidden="true"
      className={cn(
        "absolute inset-0 grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] [direction:ltr]",
        edges[way],
      )}
      style={
        {
          "--edge": `${longestText(ticks) / 2}ch`,
          // The names keep the other end free.
          "--top": below ? "0.5rem" : "0px",
          "--bottom": below ? "0px" : "0.5rem",
        } as CSSProperties
      }
      suppressHydrationWarning
    >
      <MarimekkoNames
        {...names}
        {...{ slot, way, columns, ticks, below, areaRef }}
        active={active?.column}
      />
      <div
        ref={areaRef as RefObject<HTMLDivElement>}
        data-slot={`${slot}-area`}
        className={cn("relative col-start-2 row-start-2", turns[way])}
      >
        {columns.map(({ at, wide, parts }, i) =>
          parts.length > 0 ? null : (
            // Nothing to draw is not nobody there: a line keeps the column's place.
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a column is its place in the data, and names may repeat
              key={i}
              data-slot={`${slot}-hollow`}
              className={cn(
                "absolute min-h-0.5 min-w-0.5 bg-border forced-colors:bg-[CanvasText]",
                boxes[way],
              )}
              style={boxOf(Math.min(at, 99.5), wide, 0, wide > 0 ? 0 : 100)}
            />
          ),
        )}
        {columns
          .flatMap(({ parts }) => parts)
          .map((part, i) => {
            const { key, color: given } = series[part.series] as ChartSeries;
            const { color, fill } = seriesStyle(part.series, given);
            const text = textAt?.(part);
            return (
              <span
                key={`${part.column} ${part.series}`}
                data-slot={`${slot}-tile`}
                data-tile={i}
                data-series={key}
                className={cn(
                  "absolute transition-opacity duration-150 [container-type:size] motion-reduce:transition-none",
                  boxes[way],
                  lit >= 0 && lit !== part.series && "opacity-35",
                )}
                style={partBox(part)}
              >
                <span
                  data-slot={`${slot}-fill`}
                  className={cn(
                    "absolute rounded-xs [print-color-adjust:exact]",
                    insets[way],
                    fill,
                  )}
                  style={
                    { ...colorOf(color), "--gap": `${Math.max(0, gap) / 2}px` } as CSSProperties
                  }
                />
                {text === undefined ? null : (
                  <span
                    data-slot={`${slot}-number`}
                    className="absolute top-1/2 left-1/2 flex h-4 -translate-1/2 items-center overflow-hidden whitespace-nowrap rounded-xs bg-card/85 text-foreground tabular-nums [print-color-adjust:exact]"
                    // Only where all of it fits: a little too much room makes millions of pixels, and too little none.
                    style={{
                      maxWidth: `clamp(0px, (100cqw - ${longestText([text]) + 1.5}ch) * 9999, 20rem)`,
                      maxHeight: "clamp(0px, (100cqh - 1.25rem) * 9999, 1rem)",
                    }}
                    suppressHydrationWarning
                  >
                    <bdi
                      data-slot={`${slot}-number-text`}
                      className="px-0.5"
                      suppressHydrationWarning
                    >
                      {text}
                    </bdi>
                  </span>
                )}
              </span>
            );
          })}
        {outline(
          picked,
          "picked",
          "border-2 border-card outline-primary forced-colors:outline-[Highlight]",
        )}
        {outline(active, "active", "outline-foreground")}
      </div>
    </div>
  );
}
