"use client";

import { type CSSProperties, forwardRef, useId } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  areaPath,
  chartColors,
  linePath,
  readValue,
  valueRuns,
  xPercent,
  yPercent,
} from "../../lib/chart-utils.js";

export interface SparklineOwnProps {
  /** The values, oldest first. `null` leaves a gap. */
  data: readonly (number | null)[];
  /** Accessible name: with it, an image named by it. Without it, hidden as decoration. */
  label?: string | undefined;
  /** Fills a soft glow under the line. Default false. */
  area?: boolean | undefined;
  /** Any CSS colour. Default the first chart colour. */
  color?: string | undefined;
}

export type SparklineProps = SparklineOwnProps & Omit<PartProps<"span">, "children">;

/** Percentages to three decimals, so the markup stays short. */
const round = (n: number) => Math.round(n * 1000) / 1000;

/** The shape of a trend, small enough to sit beside a number. It runs from the lowest value to the highest, not from zero. */
export const Sparkline = forwardRef<HTMLElement, SparklineProps>(function Sparkline(
  { data, label, area = false, color = chartColors[0], ...props },
  ref,
) {
  const gradientId = `${useId()}-area`;
  // `Array.from` visits an array's holes too, so they are missing values like any other.
  const runs = valueRuns(Array.from(data, (_, index) => readValue(data, String(index))));
  const values = runs.flatMap((run) => run.values);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  // Averages of equal values differ in their last digits: that is rounding, not a change to draw.
  const flat = hi - lo <= Math.max(Math.abs(lo), Math.abs(hi)) * 1e-9;
  const lines = runs.map((run) =>
    run.values.map((value, k) => ({
      x: round(xPercent(run.start + k, data.length, "point")),
      // Equal values have no range to spread over, so they run at mid-height.
      y: flat ? 50 : round(yPercent(value, lo, hi)),
    })),
  );
  const latest = lines.at(-1)?.at(-1);
  // No line reaches a value alone between gaps, so it is a point. The latest value has the dot.
  const alone = lines.filter((points) => points.length === 1 && points[0] !== latest).flat();
  const joined = lines.filter((points) => points.length > 1);
  const line = joined.map((points) => linePath(points, "smooth")).join("");
  const glow = area ? joined.map((points) => areaPath(points, "smooth", 100)).join("") : "";
  const colorStyle = { "--chart-color": color } as CSSProperties;
  // A caller can also name it the way any element is named. Hidden, it would lose that name.
  const named = label || props["aria-label"] || props["aria-labelledby"];

  return usePart(
    "span",
    "sparkline",
    "relative inline-block h-8 w-24 shrink-0 align-middle",
    {
      ...props,
      children: (
        // Inset by the dot's radius, so the dot stays inside the sparkline at any size. The dot and
        // the points are backgrounds, which browsers leave out of print unless told to keep them.
        <span data-slot="sparkline-plot" className="absolute inset-0.75 [print-color-adjust:exact]">
          <svg
            data-slot="sparkline-svg"
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            {glow ? (
              <>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: color, stopOpacity: 0.24 }} />
                  <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
                </linearGradient>
                <path data-slot="sparkline-area" d={glow} fill={`url(#${gradientId})`} />
              </>
            ) : null}
            {line ? (
              <path
                data-slot="sparkline-line"
                d={line}
                className="fill-none stroke-[1.5] stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
                style={colorStyle}
              />
            ) : null}
          </svg>
          {alone.map((point) => (
            <span
              key={point.x}
              data-slot="sparkline-point"
              className="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) forced-colors:bg-[CanvasText]"
              style={{ ...colorStyle, left: `${point.x}%`, top: `${point.y}%` }}
            />
          ))}
          {latest ? (
            <span
              data-slot="sparkline-dot"
              className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card forced-colors:bg-[CanvasText]"
              style={{ ...colorStyle, left: `${latest.x}%`, top: `${latest.y}%` }}
            />
          ) : null}
        </span>
      ),
    },
    ref,
    named ? { role: "img", "aria-label": label } : { "aria-hidden": "true" },
  );
});
