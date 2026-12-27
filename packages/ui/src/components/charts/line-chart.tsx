"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useContext,
  useId,
  useMemo,
} from "react";
import { ChartGroupContext, ChartPanelContext } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import {
  areaPath,
  colorOf,
  labelOf,
  lineDashes,
  linePath,
  readValue,
  round,
  seriesColor,
  tickTexts,
  valueFormat,
  valueRuns,
} from "../../lib/chart-utils.js";
import { CartesianChart, type ChartMarksView, type ChartSeriesView } from "./chart-parts.js";
import {
  type ErasedLineChartProps,
  FramedLineChart,
  type LineChartOwnProps,
  type LineChartProps,
  type LineChartSeries,
  type LineChartZone,
} from "./line-chart-additions.js";

export type { LineChartOwnProps, LineChartProps, LineChartSeries, LineChartZone };

/** What a chart without a frame takes. */
type PlainProps =
  | "data"
  | "index"
  | "series"
  | "label"
  | "description"
  | "curve"
  | "legend"
  | "format"
  | "axisFormat"
  | "locale"
  | "indexLabel"
  | "noValueLabel"
  | "emptyLabel";

/** Any of the others needs one, whatever its value: a chart mustn't be made anew when a choice is taken back. */
const framed: Readonly<Record<Exclude<keyof LineChartOwnProps, PlainProps>, true>> = {
  showLabel: true,
  summary: true,
  size: true,
  loading: true,
  loadingLabel: true,
  animate: true,
  legendPlacement: true,
  tooltip: true,
  indexAxis: true,
  valueAxis: true,
  grid: true,
  guide: true,
  rowWidth: true,
  group: true,
  timeZone: true,
  annotations: true,
  range: true,
  defaultRange: true,
  onRangeChange: true,
  hiddenSeries: true,
  defaultHiddenSeries: true,
  onHiddenSeriesChange: true,
  value: true,
  defaultValue: true,
  onValueChange: true,
  idKey: true,
  text: true,
  children: true,
  indexScale: true,
  valueScale: true,
  baseline: true,
  min: true,
  max: true,
  gaps: true,
  points: true,
  labels: true,
  rebase: true,
  zones: true,
  forecastLabel: true,
  noBaseLabel: true,
};
const framedSeries = [
  "points",
  "forecastFrom",
  "rowLabelKey",
  "muted",
  "axis",
  "format",
] as const satisfies readonly (keyof LineChartSeries)[];

const needsFrame = (props: ErasedLineChartProps) =>
  Object.entries(props).some(
    ([name, value]) => value !== undefined && Object.hasOwn(framed, name),
  ) ||
  props.legend === "toggle" ||
  props.curve?.startsWith("step") === true ||
  props.series.some((item) => framedSeries.some((name) => item[name] !== undefined));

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
                  : "stroke-border [vector-effect:non-scaling-stroke] [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)]"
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
            className="fill-none stroke-(length:--glowyx-chart-line-width,2px) stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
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
                className="pointer-events-none absolute size-(--glowyx-chart-dot-size,--spacing(1.5)) -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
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

const PlainChart = forwardRef<HTMLElement, ErasedLineChartProps>(function LineChart(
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
  const resolved = useFormatLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatTicks = (ticks: readonly number[]) => tickTexts(ticks, resolved, format, axisFormat);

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
    "relative @container flex h-(--glowyx-chart-frame-height,--spacing(64)) min-w-0 break-inside-avoid flex-col gap-3 text-(length:--glowyx-chart-axis-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))]",
    {
      // Without a frame there is nothing of the frame's among them.
      ...(props as Omit<PartProps<"figure">, "children">),
      children: (
        <CartesianChart
          chart="line-chart"
          mode="point"
          label={label}
          description={description}
          descriptionId={descriptionId}
          rows={data.map((row) => labelOf(row, index))}
          series={views}
          values={values}
          formatValue={(value) => formatValue.format(value)}
          formatTicks={formatTicks}
          legend={Boolean(legend ?? series.length > 1)}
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
              curve={curve as "smooth" | "linear"}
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

/** Within a Chart Panel or a Chart Group the frame is what they speak to. */
const Chart = forwardRef<HTMLElement, ErasedLineChartProps>(function LineChart(props, ref) {
  const outer = [useContext(ChartPanelContext), useContext(ChartGroupContext)];
  const Drawn = outer.some(Boolean) || needsFrame(props) ? FramedLineChart : PlainChart;
  return <Drawn {...props} ref={ref} />;
});

/** A trend over an ordered axis, with up to five series, any of which can fill the area beneath it. */
export const LineChart = Chart as unknown as <T extends object, S extends IndexScaleKind = "label">(
  props: LineChartProps<T, S> & RefAttributes<HTMLElement>,
) => ReactElement;
