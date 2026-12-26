"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useRef,
} from "react";
import { type ChartPointer, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { pointOnCircle } from "../../lib/arc-path.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { type ChartSummaryText, summarizeSeries } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  valueFormat,
} from "../../lib/chart-utils.js";
import { radarPaths, radarScale } from "../../lib/radar-chart-layout.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { PolarGrid } from "./polar-grid.js";

export interface RadarChartSeries<K extends string = string> extends ChartSeries<K> {
  /** Tints what the outline encloses. Default true. */
  area?: boolean | undefined;
}

export interface RadarChartOwnProps<T extends object = object> extends ChartFigureProps {
  /** One row for each quality, clockwise from the top. */
  data: readonly T[];
  /** The field that names the qualities. */
  index: LabelKey<T>;
  /** The number fields to draw, an outline each: one to three. */
  series: readonly RadarChartSeries<NumericKey<T>>[];
  /** The value in the middle. Default 0, or with values below it the next round number under them. */
  min?: number | undefined;
  /** The value at the rim. Values over it stop there. Default the next round number. */
  max?: number | undefined;
  /**
   * The field with each quality's own maximum, where they have different units. Every spoke then runs from zero to its own,
   * and the rings show percent.
   */
  maxKey?: NumericKey<T> | undefined;
  /** Rings with corners at the spokes, or round ones. Default "polygon". */
  grid?: "polygon" | "circle" | undefined;
  /** Default "linear". */
  curve?: "linear" | "smooth" | undefined;
  /** Whether each value has a dot. One between two gaps always has. Default true. */
  points?: boolean | undefined;
  /** About how many rings; they lie at round numbers. Default 4. */
  rings?: number | undefined;
  /** Writes the numbers on the rings. Default true. */
  ringLabels?: boolean | undefined;
  /** Default more than one series. */
  legend?: boolean | undefined;
  /** Header of the hidden table's column of maxima, with `maxKey`. Default "Maximum". */
  maxLabel?: string | undefined;
  /** The sentences of the summary for screen readers, for another language. */
  text?: Partial<ChartSummaryText> | undefined;
}

export type RadarChartProps<T extends object = object> = RadarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<RadarChartOwnProps<object>, "index" | "series" | "maxKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly RadarChartSeries[];
    maxKey?: string | undefined;
  };

const slot = "radar-chart";

/** Names stand beside the circle from 20rem on, and are numbers with a key in a smaller place. */
const widths = {
  sm: "max-w-(--glowyx-radar-chart-width,--theme(--container-xs))",
  md: "max-w-(--glowyx-radar-chart-width,--theme(--container-sm))",
  lg: "max-w-(--glowyx-radar-chart-width,--theme(--container-lg))",
} as const;

const scaled = "[vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";
/** For the first series, and in the dark only. */
const glow = {
  filter:
    "drop-shadow(0 0 4px color-mix(in oklab, var(--chart-color) calc(55% * var(--glow-dark, 0)), transparent))",
} as CSSProperties;

const Chart = forwardRef<HTMLElement, ErasedProps>(function RadarChart(
  {
    data,
    index,
    series,
    min,
    max,
    maxKey,
    grid = "polygon",
    curve = "linear",
    points = true,
    rings = 4,
    ringLabels = true,
    legend = series.length > 1,
    maxLabel = "Maximum",
    text,
    size = "md",
    format,
    locale: givenLocale,
    indexLabel,
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const names = data.map((row) => labelOf(row, index));
  const values = series.map(({ key }) => data.map((row) => readValue(row, key)));
  const maxima = maxKey === undefined ? undefined : data.map((row) => readValue(row, maxKey));
  const all = values.flat();
  const number = exactFormat(maxima ? [...all, ...maxima] : all, locale, format);
  const percent = valueFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const textOf = (value: number | null | undefined) =>
    value === null || value === undefined ? noValueLabel : number.format(value);

  const scale = radarScale(all, { min, max, rings, maxima, locale, format });
  const shares = values.map((line) =>
    line.map((value, row) => (value === null ? null : scale.shareOf(value, row))),
  );
  const item = series.map((each, s) => ({ ...each, ...seriesStyle(s, each.color) }));

  const plotRef = useRef<HTMLDivElement>(null);
  const motion = useChartMotion(
    shares.map((line) =>
      line.map((share) => (share === null ? null : Math.min(1, Math.max(0, share)) * 100)),
    ),
    { ref: plotRef, series: series.map(({ key }) => key), keys: names, animate },
  );
  const radii = motion.values.map((line) =>
    line.map((radius) => (radius === null ? null : radius * motion.reveal)),
  );

  const angleOf = (row: number) => (row * 360) / data.length;
  /** The spoke that points the way of the pointer. */
  const locate = ({ x, y, width, height }: ChartPointer) => {
    const plot = plotRef.current?.getBoundingClientRect();
    const circle = plotRef.current
      ?.querySelector(`[data-slot="${slot}-grid-square"]`)
      ?.getBoundingClientRect();
    // The circle isn't in the middle of the plot: a key may stand below it.
    const middle =
      plot && circle?.width
        ? {
            x: circle.left - plot.left + circle.width / 2,
            y: circle.top - plot.top + circle.height / 2,
          }
        : { x: width / 2, y: height / 2 };
    const angle = (Math.atan2(x - middle.x, middle.y - y) * 180) / Math.PI;
    return Math.round(((angle + 360) % 360) / (360 / data.length)) % data.length;
  };
  const cursor = useChartCursor({
    items: names,
    plotRef,
    start: 0,
    locate,
    // A circle has no end: after the last spoke comes the first.
    step: (from, key) => {
      const on = /^Arrow(Right|Up)$/.test(key) ? 1 : /^Arrow/.test(key) ? -1 : 0;
      return on ? (from + on + names.length) % names.length : null;
    },
    textAt: (row) =>
      `${names[row]}: ${series.map(({ label }, s) => `${label} ${textOf(values[s]?.[row])}`).join(", ")}`,
  });
  const active = cursor.active;
  // With one or two spokes there is nothing to enclose.
  const bars = data.length < 3;

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={all.every((value) => value === null)}
      summaryText={summarizeSeries(names, series, maxima ? shares : values, {
        formatValue: (value) => (maxima ? percent : number).format(value),
        text: {
          change: "{series}: highest {highest} at {highestAt}, lowest {lowest} at {lowestAt}.",
          ...text,
        },
      })}
      table={{
        head: [
          indexLabel ?? index,
          ...series.map(({ label }) => label),
          ...(maxima ? [maxLabel] : []),
        ],
        rows: names.map((header, row) => ({
          header,
          cells: [...values, ...(maxima ? [maxima] : [])].map((line) => textOf(line[row])),
        })),
      }}
      handle={{
        label: props.label,
        rows: names,
        values,
        visible: names.map((_, row) => row),
        series: item.map((each, s) => ({
          ...each,
          index: s,
          hidden: false,
          dimmed: false,
          muted: false,
          axis: "start",
          swatch: "line",
        })),
        show: cursor.show,
        hide: cursor.hide,
      }}
    >
      {legend ? (
        // The table for screen readers says the same.
        <ChartLegend series={series} aria-hidden="true" className="justify-center" />
      ) : null}
      <div data-slot={`${slot}-body`} className={cn("mx-auto w-full", widths[size])}>
        <ChartFigurePlot slot={slot} label={props.label} cursor={cursor} plotRef={plotRef}>
          <PolarGrid
            slot={`${slot}-grid`}
            shape={grid}
            axes={names.map((label, row) => ({ label, angle: angleOf(row) }))}
            rings={scale.rings.map((ring) => (ringLabels ? ring : { fraction: ring.fraction }))}
            active={active}
            className="max-w-none p-1"
            overlay={
              active === null ? null : (
                // Over the half of the circle that the spoke isn't in, so that its values can still be seen, and as
                // wide as the plot: beside a small circle there is more room for words than in it.
                <div
                  data-slot={`${slot}-values`}
                  className="absolute inset-y-0 w-[100cqi]"
                  style={{ left: "calc(50% - 50cqi)" }}
                >
                  <ChartTooltip
                    x={50}
                    y={pointOnCircle(angleOf(active), 1).y <= 0 ? 49 : 51}
                    title={names[active]}
                    rows={item.map(({ key, label, color }, s) => {
                      const share = shares[s]?.[active] ?? null;
                      return {
                        key,
                        label,
                        color,
                        index: s,
                        swatch: "line",
                        value: textOf(values[s]?.[active]),
                        note: maxima && share !== null ? percent.format(share) : undefined,
                      };
                    })}
                  />
                </div>
              )
            }
          >
            {item.map(({ key, color, dash, cap, area = true }, s) => {
              const line = radii[s] ?? [];
              const paths = bars ? null : radarPaths(line, curve);
              // Where all is zero no outline can be seen, and a dot in the middle says that there is one.
              const flat = !shares[s]?.some((share) => (share ?? 0) > 0);
              return (
                <g
                  key={key}
                  data-slot={`${slot}-series`}
                  data-series={key}
                  className="fill-none stroke-(--chart-color) stroke-2"
                  style={{ ...colorOf(color), ...(s === 0 ? glow : {}) }}
                >
                  {paths && area ? (
                    <path
                      data-slot={`${slot}-area`}
                      d={paths.area}
                      className="fill-(--chart-color)/15 stroke-none [print-color-adjust:exact] forced-colors:fill-none"
                    />
                  ) : null}
                  {paths ? (
                    <path
                      data-slot={`${slot}-line`}
                      d={paths.line}
                      strokeDasharray={dash || undefined}
                      strokeLinecap={cap}
                      strokeLinejoin="round"
                      className={scaled}
                    />
                  ) : null}
                  {line.map((radius, row) => {
                    if (radius === null) return null;
                    const { x, y } = pointOnCircle(angleOf(row), radius);
                    const beside = (step: number) =>
                      line[(row + step + line.length) % line.length] ?? null;
                    const lone = beside(1) === null && beside(-1) === null;
                    // Along the upright spoke, and then turned to its own.
                    const turn = `rotate(${angleOf(row)})`;
                    return (
                      // biome-ignore lint/suspicious/noArrayIndexKey: a value is its spoke, and names may repeat
                      <g key={row} data-slot={`${slot}-value`}>
                        {bars ? (
                          <path
                            data-slot={`${slot}-bar`}
                            transform={turn}
                            d={`M${(s - (series.length - 1) / 2) * 12} 0v${-radius}`}
                            strokeDasharray={dash || undefined}
                            className="stroke-8 forced-colors:stroke-[CanvasText]"
                          />
                        ) : null}
                        {(shares[s]?.[row] ?? 0) > 1 + 1e-9 ? (
                          <path
                            data-slot={`${slot}-over`}
                            transform={turn}
                            d="M0 -100V-107"
                            className={scaled}
                          />
                        ) : null}
                        {(bars ? flat : points || row === active || lone || flat) ? (
                          <circle
                            data-slot={`${slot}-point`}
                            data-active={row === active ? "" : undefined}
                            cx={x}
                            cy={y}
                            r={row === active ? 5 : 3.5}
                            className="fill-(--chart-color) stroke-[1.5] stroke-card [print-color-adjust:exact] [vector-effect:non-scaling-stroke] forced-colors:fill-[CanvasText]"
                          />
                        ) : null}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </PolarGrid>
        </ChartFigurePlot>
      </div>
    </ChartFigure>
  );
});

/** Compares one to three profiles over the same five to eight qualities. */
export const RadarChart = Chart as unknown as <T extends object>(
  props: RadarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
