"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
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
import {
  barFills,
  type ChartSeries,
  colorOf,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  seriesColor,
  tickTexts,
  valueFormat,
} from "../../lib/chart-utils.js";
import { FramedBars, type FramedBarsProps } from "./bar-chart-additions.js";
import type { ChartBarLabels } from "./chart-bars.js";
import type { ChartBaseProps } from "./chart-frame.js";
import {
  CartesianChart,
  ChartLegend,
  type ChartMarksView,
  type ChartSeriesView,
} from "./chart-parts.js";

/**
 * With the first thirteen props alone a chart is the plain one it always was. Any of the others, or a Chart Group or a
 * Chart Panel around it, draws it on a Chart Frame, with that one's axes, tooltip and keyboard for both orientations.
 */
export interface BarChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row per category, in the order they are drawn. The chart never sorts. */
  data: readonly T[];
  /** The text or number field that names each row: shown as written beside its bars or under them, in the tooltip and in the table. With `indexScale="time"` it holds dates as text, such as "2026-03-01", or milliseconds. */
  index: LabelKey<T>;
  /** The number fields to draw, one bar in each group, up to three. */
  series: readonly ChartSeries<NumericKey<T>>[];
  /** Columns, or a list of rows for long names. Default "vertical". */
  orientation?: "vertical" | "horizontal" | undefined;
  /**
   * The values at the ends of the bars: beyond them, in them where they fit, or in them where they fit and else beyond.
   * Default "none", and "outside" in a horizontal chart on a Chart Frame that has no `axis`.
   */
  labels?: ChartBarLabels | undefined;
  /** The rows that keep their colour, by their text in the index field, while the others go grey. Null for none. */
  highlight?: string | readonly string[] | null | undefined;
  /** For one series: its colour, a tone for gains and one for losses, or a colour for each row. Default "series". */
  colorBy?: "series" | "sign" | "row" | undefined;
  /** A pale bar over the whole axis behind each bar. Default false. */
  track?: boolean | undefined;
  /** For one series: the field with each row's goal, a dashed line across its bar. */
  goalKey?: NumericKey<T> | undefined;
  /** Default "Goal". */
  goalLabel?: string | undefined;
  /** Stands after a goal that is reached. Default "reached". */
  reachedLabel?: string | undefined;
  /** For one series: the field with an earlier value, a wider pale bar behind. */
  compareKey?: NumericKey<T> | undefined;
  /** Names the earlier values, such as "Last year". Default "Before". */
  compareLabel?: string | undefined;
  /** Writes the change since the earlier value at the bar's end, in percent. Default false. */
  changeLabels?: boolean | undefined;
  /** Whether more is better, or less, as with costs. It decides on the tones and on when a goal is reached. Default "up". */
  goodWhen?: "up" | "down" | undefined;
  /** At most 3rem thick, 0.5rem, or the whole band. More than 60 columns take the whole band. Default "auto". */
  barSize?: "auto" | "thin" | "full" | undefined;
  /** Rows one after the other, or bars at their date, as wide as one period. Default "label". */
  indexScale?: "label" | "time" | undefined;
  /** The ends of the value axis. It always has zero: a `min` above it, and a `max` below it, change nothing. */
  min?: number | undefined;
  max?: number | undefined;
  /** "symlog" spreads values that differ by powers of ten. Default "linear". */
  valueScale?: "linear" | "symlog" | undefined;
  /** In a horizontal chart, gridlines and an axis under the bars. Default false. */
  axis?: boolean | undefined;
}

export type BarChartProps<T extends object = object> = BarChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** What the plain chart takes, with the row type erased. */
interface PlainProps extends Omit<PartProps<"figure">, "children" | "defaultValue"> {
  data: readonly object[];
  index: string;
  series: readonly ChartSeries[];
  label: string;
  description?: string | undefined;
  orientation?: "vertical" | "horizontal" | undefined;
  legend?: boolean | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  axisFormat?: Intl.NumberFormatOptions | undefined;
  locale?: Intl.LocalesArgument | undefined;
  indexLabel?: string | undefined;
  noValueLabel?: string | undefined;
  emptyLabel?: string | undefined;
}

const rootClasses = {
  vertical:
    "relative @container flex h-(--glowyx-chart-frame-height,--spacing(64)) min-w-0 break-inside-avoid flex-col gap-3 text-(length:--glowyx-chart-axis-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))]",
  horizontal:
    "relative @container flex min-w-0 flex-col gap-3 text-(length:--glowyx-chart-axis-text,--theme(--text-xs))/[var(--tw-leading,--theme(--text-xs--line-height))]",
};

const percent = (n: number) => `${round(n)}%`;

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
        // Borders have a size of their own, and a zero draws nothing.
        value === 0 && "border-0 forced-colors:border-0",
        className,
      )}
      style={{ ...colorOf(series.color), ...style }}
    />
  );
}

/** Vertical: the gridlines, the band behind the active category with a line on both sides, and a group of bars for each row. */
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
                  : "stroke-border [vector-effect:non-scaling-stroke] [:where(&)]:[stroke-width:var(--glowyx-chart-grid-line,revert-layer)]"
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
          className="pointer-events-none absolute inset-y-0 border-x border-foreground/20 bg-foreground/2 [print-color-adjust:exact] forced-colors:border-[CanvasText]"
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
          // Equal columns, whatever their bars' borders take: a wider bar would look like more. The plot takes the
          // pointer: WebKit tells nobody that the mouse left a bar which new rows removed.
          className="pointer-events-none absolute inset-y-0 grid auto-cols-[minmax(0.125rem,var(--glowyx-bar-chart-bar-width,3rem))] grid-flow-col grid-rows-1 items-end justify-center gap-(--glowyx-bar-chart-gap,--spacing(0.5))"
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
                    ? "relative self-start rounded-b-[var(--glowyx-chart-bar-radius,calc(var(--radius)/4))] transition-[height,top]"
                    : "relative rounded-t-[var(--glowyx-chart-bar-radius,calc(var(--radius)/4))] transition-[height,bottom]"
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
      suppressHydrationWarning
    >
      {rows.map((row, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, and the caller's labels may repeat
          key={i}
          data-slot="bar-chart-row"
          className="grid break-inside-avoid grid-cols-[minmax(0,1fr)_var(--chart-value-column)] items-center gap-x-3 gap-y-1 @md:grid-cols-[var(--chart-label-column)_minmax(0,1fr)_var(--chart-value-column)]"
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
                      "col-start-1 h-(--glowyx-bar-chart-bar-height,--spacing(4)) @md:col-start-2",
                      value < 0
                        ? "justify-self-end rounded-s-[var(--glowyx-chart-bar-radius,calc(var(--radius)/4))] transition-[margin-inline-end,width]"
                        : "rounded-e-[var(--glowyx-chart-bar-radius,calc(var(--radius)/4))] transition-[margin-inline-start,width]",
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
                  <bdi suppressHydrationWarning>{texts[s]?.[i]}</bdi>
                </span>
              </Fragment>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

const PlainBars = forwardRef<HTMLElement, PlainProps>(function BarChart(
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
  const resolved = useFormatLocale(locale);
  const formatValue = useMemo(() => valueFormat(resolved, format), [resolved, format]);
  const formatTicks = (ticks: readonly number[]) => tickTexts(ticks, resolved, format, axisFormat);

  const rows = data.map((row) => labelOf(row, index));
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
    rootClasses[orientation],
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
              <p
                data-slot="bar-chart-description"
                id={descriptionId}
                className="sr-only"
                suppressHydrationWarning
              >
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
            formatTicks={formatTicks}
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
    },
  );
});

/** These say how another prop is read. By themselves they change nothing, and a figure doesn't know them. */
const words = ["goalLabel", "reachedLabel", "compareLabel", "goodWhen"] as const;

type FrameProp = Exclude<keyof FramedBarsProps, keyof PlainProps | (typeof words)[number]>;
/** Each of these needs a ChartFrame. A record, so that a prop that is forgotten here doesn't compile. */
const frameProps: Record<FrameProp, true> = {
  labels: true,
  highlight: true,
  colorBy: true,
  track: true,
  goalKey: true,
  compareKey: true,
  changeLabels: true,
  barSize: true,
  indexScale: true,
  min: true,
  max: true,
  valueScale: true,
  axis: true,
  showLabel: true,
  summary: true,
  size: true,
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
  loading: true,
  loadingLabel: true,
  animate: true,
};
const frameNames = Object.keys(frameProps) as FrameProp[];

const Chart = forwardRef<HTMLElement, FramedBarsProps>(function BarChart(props, ref) {
  const group = useContext(ChartGroupContext);
  const panel = useContext(ChartPanelContext);
  const { legend } = props;
  if (
    group ||
    panel ||
    legend === "toggle" ||
    frameNames.some((name) => props[name] !== undefined)
  ) {
    return <FramedBars {...props} ref={ref} />;
  }
  const plain = { ...props };
  for (const name of words) delete plain[name];
  return <PlainBars {...plain} legend={legend} ref={ref} />;
});

/** Bars that compare categories or periods, as columns or as ranked rows, with up to three series in each group. */
export const BarChart = Chart as unknown as <T extends object>(
  props: BarChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
