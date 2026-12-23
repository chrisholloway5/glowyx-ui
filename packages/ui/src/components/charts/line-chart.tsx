"use client";

import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefAttributes,
  useId,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  areaPath,
  type ChartSeries,
  lineDashes,
  linePath,
  type NumericKey,
  readValue,
  round,
  seriesColor,
  tickFormat,
  valueFormat,
  valueRuns,
} from "../../lib/chart-utils.js";
import {
  CartesianChart,
  type ChartMarksView,
  type ChartSeriesView,
  useChartLocale,
} from "./chart-parts.js";

export interface LineChartSeries<K extends string = string> extends ChartSeries<K> {
  /** Fills the area under the line, fading to its base. Default false. */
  area?: boolean | undefined;
}

export interface LineChartOwnProps<T extends object> {
  /** One row per point, in the order they are drawn. The chart never sorts. */
  data: readonly T[];
  /** The field that names each row: shown as written on the x axis, in the tooltip and in the table. */
  index: keyof T & string;
  /** The number fields to draw, one line each, up to five. */
  series: readonly LineChartSeries<NumericKey<T>>[];
  /** Accessible name of the chart, and of its data cursor and table. */
  label: string;
  /** What the chart shows, read after its name. */
  description?: string | undefined;
  /** Default "smooth". */
  curve?: "smooth" | "linear" | undefined;
  /** Default: more than one series. */
  legend?: boolean | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  axisFormat?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  indexLabel?: string | undefined;
  noValueLabel?: string | undefined;
  emptyLabel?: string | undefined;
}

export type LineChartProps<T extends object> = LineChartOwnProps<T> &
  Omit<PartProps<"figure">, "children">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<LineChartOwnProps<object>, "data" | "index" | "series"> &
  Omit<PartProps<"figure">, "children"> & {
    data: readonly object[];
    index: string;
    series: readonly LineChartSeries[];
  };

const colorOf = (color: string) => ({ "--chart-color": color }) as CSSProperties;

function LineMarks({
  view,
  series,
  values,
  curve,
  gradientId,
}: {
  view: ChartMarksView;
  series: readonly (ChartSeriesView & { area: boolean })[];
  values: readonly (readonly (number | null)[])[];
  curve: "smooth" | "linear";
  gradientId: string;
}) {
  const baseline = round(view.y(0));
  const negative = (view.ticks[0]?.value ?? 0) < 0;
  // Worked out once: a series' area, line and lone points all read the same runs.
  const lines = series.map((item, s) => ({
    ...item,
    runs: valueRuns(values[s] ?? []).map((run) => ({
      start: run.start,
      points: run.values.map((value, k) => ({
        x: round(view.x(run.start + k)),
        y: round(view.y(value)),
      })),
    })),
  }));
  const active = view.active;

  return (
    <>
      <svg
        data-slot="line-chart-svg"
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        {view.ticks.map((tick) => {
          const zero = negative && tick.value === 0;
          return (
            <line
              key={tick.value}
              data-slot="line-chart-grid"
              data-zero={zero ? "" : undefined}
              x1={0}
              x2={100}
              y1={round(tick.y)}
              y2={round(tick.y)}
              className={
                zero
                  ? "stroke-foreground/30 [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
                  : "stroke-border [vector-effect:non-scaling-stroke]"
              }
            />
          );
        })}
        {series.map((item, s) =>
          item.area ? (
            <linearGradient key={item.key} id={`${gradientId}-${s}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: item.color, stopOpacity: 0.24 }} />
              <stop offset="1" style={{ stopColor: item.color, stopOpacity: 0 }} />
            </linearGradient>
          ) : null,
        )}
        {lines.map((item, s) =>
          item.area ? (
            <path
              key={item.key}
              data-slot="line-chart-area"
              data-series={item.key}
              d={item.runs
                .filter((run) => run.points.length > 1)
                .map((run) => areaPath(run.points, curve, baseline))
                .join("")}
              fill={`url(#${gradientId}-${s})`}
            />
          ) : null,
        )}
        {lines.map((item, s) => (
          <path
            key={item.key}
            data-slot="line-chart-line"
            data-series={item.key}
            d={item.runs
              .filter((run) => run.points.length > 1)
              .map((run) => linePath(run.points, curve))
              .join("")}
            strokeDasharray={lineDashes[s % 5] || undefined}
            strokeLinecap={s % 5 === 2 ? "round" : undefined}
            className="fill-none stroke-2 stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
            style={colorOf(item.color)}
          />
        ))}
      </svg>
      {lines.flatMap((item) =>
        item.runs
          .filter((run) => run.points.length === 1)
          .map((run) => {
            const point = run.points[0] as { x: number; y: number };
            return (
              <span
                key={`${item.key}-${run.start}`}
                data-slot="line-chart-point"
                data-series={item.key}
                aria-hidden="true"
                className="absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                style={{ ...colorOf(item.color), left: `${point.x}%`, top: `${point.y}%` }}
              />
            );
          }),
      )}
      {active === null ? null : (
        <>
          <span
            data-slot="line-chart-guide"
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-foreground/20 [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
            style={{ left: `${view.x(active)}%` }}
          />
          {series.map((item, s) => {
            const value = values[s]?.[active];
            if (value === null || value === undefined) return null;
            return (
              <span
                key={item.key}
                data-slot="line-chart-dot"
                data-series={item.key}
                aria-hidden="true"
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card shadow-[0_0_0_8px_color-mix(in_oklch,var(--chart-color)_20%,transparent)] [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                style={{
                  ...colorOf(item.color),
                  left: `${view.x(active)}%`,
                  top: `${view.y(value)}%`,
                }}
              />
            );
          })}
        </>
      )}
    </>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function LineChart(
  {
    data,
    index,
    series,
    label,
    description,
    curve = "smooth",
    legend,
    format,
    axisFormat,
    locale,
    indexLabel,
    noValueLabel = "No data",
    emptyLabel = "No data",
    ...props
  },
  ref,
) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const resolved = useChartLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatTicks = (ticks: readonly number[]) => {
    const step = (ticks[1] as number) - (ticks[0] as number);
    return ticks.map(tickFormat(step, resolved, format, axisFormat).format);
  };

  const views = series.map((item, s) => ({
    key: item.key,
    label: item.label,
    color: seriesColor(item.color, s),
    area: item.area === true,
  }));
  const values = series.map((item) => data.map((row) => readValue(row, item.key)));
  const hasData = values.some((line) => line.some((value) => value !== null));

  return usePart(
    "figure",
    "line-chart",
    "relative @container flex h-64 min-w-0 flex-col gap-3 text-xs",
    {
      ...props,
      children: (
        <CartesianChart
          chart="line-chart"
          mode="point"
          label={label}
          description={description}
          descriptionId={descriptionId}
          rows={data.map((row) => String((row as Record<string, unknown>)[index]))}
          series={views}
          values={values}
          formatValue={(value) => formatValue.format(value)}
          formatTicks={formatTicks}
          legend={legend ?? series.length > 1}
          swatch="line"
          indexLabel={indexLabel ?? index}
          noValueLabel={noValueLabel}
          emptyLabel={emptyLabel}
        >
          {(view) => (
            <LineMarks
              view={view}
              series={views}
              values={values}
              curve={curve}
              gradientId={`${id}-area`}
            />
          )}
        </CartesianChart>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "aria-label": label,
      ...(description && hasData ? { "aria-describedby": descriptionId } : {}),
    },
  );
});

/** A trend over an ordered axis, with up to five series, any of which can fill the area beneath it. */
export const LineChart = Chart as unknown as <T extends object>(
  props: LineChartProps<T> & RefAttributes<HTMLElement>,
) => ReactNode;
