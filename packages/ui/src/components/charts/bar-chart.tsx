"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  type RefAttributes,
  useId,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  barFills,
  type ChartSeries,
  type NumericKey,
  readValue,
  seriesColor,
  tickFormat,
  valueFormat,
} from "../../lib/chart-utils.js";
import {
  CartesianChart,
  ChartLegend,
  type ChartMarksView,
  type ChartSeriesView,
  useChartLocale,
} from "./chart-parts.js";

export interface BarChartOwnProps<T extends object> {
  /** One row per category, in the order they are drawn. The chart never sorts. */
  data: readonly T[];
  /** The field that names each row: shown as written beside its bars or under them, in the tooltip and in the table. */
  index: keyof T & string;
  /** The number fields to draw, one bar in each group, up to three. */
  series: readonly ChartSeries<NumericKey<T>>[];
  /** Accessible name of the chart, and of its data cursor and table. */
  label: string;
  /** What the chart shows, read after its name. */
  description?: string | undefined;
  /** Columns, or a list of rows for long names. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /** Default: more than one series. */
  legend?: boolean | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  /** Vertical only. */
  axisFormat?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  /** Vertical only. */
  indexLabel?: string | undefined;
  noValueLabel?: string | undefined;
  emptyLabel?: string | undefined;
}

export type BarChartProps<T extends object> = BarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<BarChartOwnProps<object>, "data" | "index" | "series"> &
  Omit<PartProps<"figure">, "children"> & {
    data: readonly object[];
    index: string;
    series: readonly ChartSeries[];
  };

const rootClasses = {
  vertical: "relative @container flex h-64 min-w-0 flex-col gap-3 text-xs",
  horizontal: "relative @container flex min-w-0 flex-col gap-3 text-xs",
};

/**
 * An x label is centred under its bars, so one wider than its band would leave the axis at either end. The first and
 * the last stop at the axis's edges instead: half a band is all the room they have on that side. A hidden label takes
 * no width, or it would widen the page unseen; it is measured by its text, which this leaves alone.
 */
const xLabelClasses = [
  "[&_[data-slot=bar-chart-x-label]:first-child]:translate-x-[max(-50%,calc((var(--chart-gutter)-100cqi)/var(--chart-bands)/2))]",
  "[&_[data-slot=bar-chart-x-label]:last-child]:translate-x-[min(-50%,calc((100cqi-var(--chart-gutter))/var(--chart-bands)/2-100%))]",
  "[&_[data-slot=bar-chart-x-label][data-hidden]]:max-w-0",
];

/** Percentages to three decimals, so the markup stays short. */
const round = (n: number) => Math.round(n * 1000) / 1000;
const percent = (n: number) => `${round(n)}%`;

/** Forced colours take barFills' colours and stripes away, so there the palette tells the series apart: solid, hollow, striped. */
const forcedFills = [
  "forced-colors:bg-[CanvasText]",
  "",
  "forced-colors:forced-color-adjust-none forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_2px,transparent_2px_6px)]",
];

/** One bar in its series' colour and fill. The caller places it, sizes it and rounds its value end. */
function Bar({
  series,
  index,
  value,
  className,
  style,
}: {
  series: ChartSeriesView;
  index: number;
  value: number;
  className: string;
  style: CSSProperties;
}) {
  return (
    <span
      data-slot="bar-chart-bar"
      data-series={series.key}
      data-sign={value < 0 ? "negative" : "positive"}
      aria-hidden="true"
      className={cn(
        "duration-150 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText]",
        barFills[index % 3],
        forcedFills[index % 3],
        // Borders have a size of their own, and a zero draws nothing.
        value === 0 && "border-0 forced-colors:border-0",
        className,
      )}
      style={{ "--chart-color": series.color, ...style } as CSSProperties}
    />
  );
}

/** Vertical: the gridlines, the band behind the active category, and a group of bars for each row. */
function BarMarks({
  view,
  count,
  series,
  values,
}: {
  view: ChartMarksView;
  count: number;
  series: readonly ChartSeriesView[];
  values: readonly (readonly (number | null)[])[];
}) {
  const negative = (view.ticks[0]?.value ?? 0) < 0;
  const baseline = view.y(0);

  return (
    <>
      <svg
        data-slot="bar-chart-grid"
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
              data-slot="bar-chart-grid-line"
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
      </svg>
      {view.active === null ? null : (
        <span
          data-slot="bar-chart-band"
          aria-hidden="true"
          // Removed from under the mouse, it would hide from React that the mouse then left the plot.
          className="pointer-events-none absolute inset-y-0 bg-foreground/2"
          style={{ left: percent((view.active / count) * 100), width: percent(100 / count) }}
        />
      )}
      {Array.from({ length: count }, (_, row) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
          key={row}
          data-slot="bar-chart-group"
          // Plots don't mirror, and a grid would.
          dir="ltr"
          // Equal columns, whatever their bars' borders take: a wider bar would look like more.
          className="absolute inset-y-0 grid auto-cols-[minmax(0.125rem,3rem)] grid-flow-col grid-rows-1 items-end justify-center gap-0.5"
          style={{ left: percent(((row + 0.1) / count) * 100), width: percent(80 / count) }}
        >
          {series.map((item, s) => {
            const value = values[s]?.[row] ?? null;
            // A missing bar keeps its place, so the bars beside it keep their width and side.
            if (value === null) return <span key={item.key} />;
            return (
              <Bar
                key={item.key}
                series={item}
                index={s}
                value={value}
                // The edge at zero holds it, because borders can make a small bar taller than its value.
                className={
                  value < 0
                    ? "relative self-start rounded-b-[calc(var(--radius)/4)] transition-[height,top]"
                    : "relative rounded-t-[calc(var(--radius)/4)] transition-[height,bottom]"
                }
                style={{
                  ...(value < 0 ? { top: percent(baseline) } : { bottom: percent(100 - baseline) }),
                  height: percent(Math.abs(baseline - view.y(value))),
                }}
              />
            );
          })}
        </div>
      ))}
    </>
  );
}

/** Chinese, Japanese and Korean characters, and full-width punctuation: each is about as wide as two digits. */
const fullWidth =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/g;

/** The width of the longest text in `ch`, which is a digit's width. */
const longest = (texts: readonly string[]) =>
  Math.max(...texts.map((text) => text.length + (text.match(fullWidth)?.length ?? 0)));

/** Horizontal: a list, in which every label and value is text. */
function BarRows({
  rows,
  series,
  values,
  formatValue,
  noValueLabel,
}: {
  rows: readonly string[];
  series: readonly ChartSeriesView[];
  values: readonly (readonly (number | null)[])[];
  formatValue(value: number): string;
  noValueLabel: string;
}) {
  const present = values.flat().filter((value): value is number => value !== null);
  const lo = Math.min(0, ...present);
  const span = Math.max(0, ...present) - lo || 1;
  const zero = (-lo / span) * 100;
  const texts = values.map((line) =>
    line.map((value) => (value === null ? noValueLabel : formatValue(value))),
  );

  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list styled list-none, outside a nav
      role="list"
      data-slot="bar-chart-list"
      className="flex list-none flex-col gap-3"
      style={
        {
          "--chart-series": series.length,
          // Every row is a grid of its own, so they share these widths: bars compare only at one scale.
          "--chart-label-column": `clamp(6rem, ${longest(rows)}ch, 12rem)`,
          "--chart-value-column": `min(${longest(texts.flat()) + 1}ch, 40%)`,
        } as CSSProperties
      }
    >
      {rows.map((row, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
          key={i}
          data-slot="bar-chart-row"
          className="grid grid-cols-[minmax(0,1fr)_var(--chart-value-column)] items-center gap-x-3 gap-y-1 @md:grid-cols-[var(--chart-label-column)_minmax(0,1fr)_var(--chart-value-column)]"
        >
          <span
            data-slot="bar-chart-row-label"
            className="col-span-2 line-clamp-2 min-w-0 text-start wrap-break-word @md:col-span-1 @md:row-span-(--chart-series)"
          >
            {row}
          </span>
          {series.map((item, s) => {
            const value = values[s]?.[i] ?? null;
            return (
              <Fragment key={item.key}>
                {value === null ? null : (
                  <Bar
                    series={item}
                    index={s}
                    value={value}
                    // Held at zero, as a column is.
                    className={cn(
                      "col-start-1 h-4 @md:col-start-2",
                      value < 0
                        ? "justify-self-end rounded-s-[calc(var(--radius)/4)] transition-[margin-inline-end,width]"
                        : "rounded-e-[calc(var(--radius)/4)] transition-[margin-inline-start,width]",
                    )}
                    style={{
                      ...(value < 0
                        ? { marginInlineEnd: percent(100 - zero) }
                        : { marginInlineStart: percent(zero) }),
                      width: percent((Math.abs(value) / span) * 100),
                    }}
                  />
                )}
                <span
                  data-slot="bar-chart-value"
                  className="col-start-2 min-w-0 text-end wrap-break-word tabular-nums @md:col-start-3"
                >
                  {series.length > 1 ? (
                    <span data-slot="bar-chart-value-label" className="sr-only">
                      {item.label}{" "}
                    </span>
                  ) : null}
                  {/* A right-to-left page would move a minus sign to the number's other end. */}
                  <bdi>{texts[s]?.[i]}</bdi>
                </span>
              </Fragment>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function BarChart(
  {
    data,
    index,
    series,
    label,
    description,
    orientation = "vertical",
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
  const descriptionId = `${useId()}-description`;
  const resolved = useChartLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatTick = useMemo(
    () => tickFormat(resolved, format, axisFormat),
    [resolved, format, axisFormat],
  );

  const rows = data.map((row) => String((row as Record<string, unknown>)[index]));
  const views = series.map((item, s) => ({
    key: item.key,
    label: item.label,
    color: seriesColor(item.color, s),
  }));
  const values = series.map((item) => data.map((row) => readValue(row, item.key)));
  const hasData = values.some((line) => line.some((value) => value !== null));
  const horizontal = orientation === "horizontal";
  const showLegend = legend ?? series.length > 1;

  return usePart(
    "figure",
    "bar-chart",
    horizontal ? rootClasses.horizontal : cn(rootClasses.vertical, xLabelClasses),
    {
      ...props,
      children:
        horizontal && hasData ? (
          <>
            {showLegend ? (
              <ChartLegend slot="bar-chart-legend" series={views} swatch="bar" />
            ) : null}
            <BarRows
              rows={rows}
              series={views}
              values={values}
              formatValue={(value) => formatValue.format(value)}
              noValueLabel={noValueLabel}
            />
            {description ? (
              <p data-slot="bar-chart-description" id={descriptionId} className="sr-only">
                {description}
              </p>
            ) : null}
          </>
        ) : (
          <CartesianChart
            chart="bar-chart"
            mode="band"
            label={label}
            description={description}
            descriptionId={descriptionId}
            rows={rows}
            series={views}
            values={values}
            formatValue={(value) => formatValue.format(value)}
            formatTick={(value) => formatTick.format(value)}
            legend={showLegend}
            swatch="bar"
            indexLabel={indexLabel ?? index}
            noValueLabel={noValueLabel}
            emptyLabel={emptyLabel}
          >
            {(view) => <BarMarks view={view} count={rows.length} series={views} values={values} />}
          </CartesianChart>
        ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      "aria-label": label,
      ...(description && hasData ? { "aria-describedby": descriptionId } : {}),
      ...(horizontal ? {} : { style: { "--chart-bands": rows.length } }),
    },
  );
});

/** Bars that compare categories or periods, as columns or as ranked rows, with up to three series in each group. */
export const BarChart = Chart as unknown as <T extends object>(
  props: BarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactNode;
