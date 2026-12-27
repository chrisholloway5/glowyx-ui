"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import {
  type ChartGivenDetail,
  type ChartSeriesView,
  shownSeries,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { ValueScaleKind } from "../../lib/chart-scales.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf, type LabelKey, labelOf, type NumericKey, round } from "../../lib/chart-utils.js";
import {
  type PlacedRange,
  paddedEnds,
  type RangeBarSort,
  type RangeWords,
  rangeWords,
  readRanges,
  sortedRows,
  spanOf,
} from "../../lib/range-bar-math.js";
import { ChartBarLabel } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";

export interface RangeBarChartMarker<K extends string = string> {
  /** The field of a value within the range, such as its median. */
  key: K;
  label: string;
}

export interface RangeBarChartRange<K extends string = string> {
  /** Tells the range apart from the others, for `hiddenSeries`. */
  key: string;
  /** Its name in the legend, the tooltip and the table. */
  label: string;
  /** The field of the value it starts at. */
  low: K;
  /** The field of the value it ends at. */
  high: K;
  /** Any CSS colour. Default the chart colour of its place. */
  color?: string | undefined;
  marker?: RangeBarChartMarker<K> | undefined;
}

/** The fields that a value may come from: numbers, or on an axis of times dates. */
export type RangeBarChartKey<T, V extends ValueScaleKind> = V extends "time"
  ? TimeKey<T>
  : NumericKey<T>;

export interface RangeBarChartOwnProps<
  T extends object = object,
  V extends ValueScaleKind = ValueScaleKind,
> extends ChartBaseProps<T> {
  /** One row for each bar. */
  data: readonly T[];
  /** The field that names each row. */
  index: LabelKey<T>;
  /** The field of the value that each bar starts at. */
  lowKey?: RangeBarChartKey<T, V> | undefined;
  /** The field of the value that each bar ends at. */
  highKey?: RangeBarChartKey<T, V> | undefined;
  /** A value within the range, drawn as a tick, or as a dot where it lies outside. */
  marker?: RangeBarChartMarker<RangeBarChartKey<T, V>> | undefined;
  /** Two or three bars for each row, in place of `lowKey`, `highKey` and `marker`. */
  ranges?: readonly RangeBarChartRange<RangeBarChartKey<T, V>>[] | undefined;
  /** "horizontal" has the rows below each other, and is as high as they need. Default "horizontal". */
  orientation?: "horizontal" | "vertical" | undefined;
  /** Both ends written beyond the bar, or in it where they fit, which a line has no room for. Default "ends". */
  labels?: "none" | "ends" | "inside" | undefined;
  /** Default "bar". */
  shape?: "bar" | "capsule" | "line" | undefined;
  /** By the first range: the lowest start, the highest end or the longest range first. Default "none", as given. */
  sort?: RangeBarSort | undefined;
  /** What the values are: numbers, numbers on a scale of powers, or times. Default "linear". */
  valueScale?: V | undefined;
  /** Whether the value axis has zero, or fits the data. A range is as long on either. Default "data". */
  baseline?: "zero" | "data" | undefined;
  /** The ends of the value axis. */
  min?: number | undefined;
  max?: number | undefined;
  /** The name of the only range. Default "Range". */
  rangeLabel?: string | undefined;
  /** The columns of the hidden table. Default "Low", "High" and "Span". */
  lowLabel?: string | undefined;
  highLabel?: string | undefined;
  spanLabel?: string | undefined;
  /**
   * The summary's sentence for each range. Default "{series}: from {low} at {lowAt} to {high} at {highAt}, widest at
   * {widestAt}."
   */
  rangeSummary?: string | undefined;
}

/** A chart has one range, or a list of them. */
type Ranges<K extends string> =
  | { lowKey: K; highKey: K; ranges?: never | undefined }
  | {
      ranges: readonly RangeBarChartRange<K>[];
      lowKey?: never | undefined;
      highKey?: never | undefined;
      marker?: never | undefined;
    };

export type RangeBarChartProps<
  T extends object = object,
  V extends ValueScaleKind = ValueScaleKind,
> = RangeBarChartOwnProps<T, V> &
  Ranges<RangeBarChartKey<T, V>> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<
  RangeBarChartOwnProps,
  "index" | "idKey" | "lowKey" | "highKey" | "marker" | "ranges"
> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    idKey?: string | undefined;
    lowKey?: string | undefined;
    highKey?: string | undefined;
    marker?: RangeBarChartMarker | undefined;
    ranges?: readonly RangeBarChartRange[] | undefined;
  };

// Physical sides: left-1. A plot runs from left to right on every page, and what stands for a missing bar begins with it.

/** The height of a row in rem, of which a quarter or more is the air between two. */
const rowHeights = { sm: 1.5, md: 2.125, lg: 2.75 } as const;
/** How thick a bar gets, level and upright. */
const thickest = { horizontal: "1.25rem", vertical: "2.5rem" } as const;

const percent = (n: number) => `${round(n)}%`;
const middle = "-translate-x-1/2 -translate-y-1/2";

/**
 * The text beyond one end of a level bar. Where the plot has no room for it there, it goes into the bar, and where that is
 * too short, to the plot's edge. CSS measures it, so the server's page is right, too: a difference that is multiplied by
 * thousands is far past either limit.
 */
function EndLabel({
  at,
  to,
  length,
  back,
  dotted,
  line,
  children,
}: {
  at: string;
  to: number;
  length: number;
  back: boolean;
  dotted: string;
  line: boolean;
  children: string;
}) {
  const { slot } = useChartFrame("RangeBarChart");
  // On a thin line it would hide what it stands for.
  const fits = line ? "-9999px" : `(${round(length)}cqi - 100% - 8px) * 9999`;
  const edge = line ? "4px" : "0px";
  const beyond = `4px + ${dotted}`;
  const left = `${round(to)}cqi`;
  const right = `${round(100 - to)}cqi`;
  const shift = back
    ? `clamp(-100% - (${beyond}), (100% + ${beyond} - ${left}) * 9999, max(-1 * ${left} - ${edge}, min(4px, ${fits})))`
    : `clamp(min(${beyond}, ${right} - 100% + ${edge}, max(-100% - 4px, -1 * ${fits})), (${right} - 100% - (${beyond})) * 9999, ${beyond})`;
  return (
    <span
      data-slot={`${slot}-end-label`}
      className="absolute whitespace-nowrap rounded-xs bg-card/85 px-0.5 text-foreground tabular-nums leading-4 [print-color-adjust:exact]"
      style={{ top: at, left: percent(to), translate: `${shift} -50%` }}
    >
      <bdi data-slot={`${slot}-end-label-text`} suppressHydrationWarning>
        {children}
      </bdi>
    </span>
  );
}

function Bars({
  ranges,
  shape,
  labels,
  words,
}: {
  ranges: readonly PlacedRange[];
  shape: "bar" | "capsule" | "line";
  labels: "none" | "ends" | "inside";
  words: RangeWords;
}) {
  const frame = useChartFrame("RangeBarChart");
  const { slot, visible, orientation } = frame;
  const upright = orientation === "vertical";
  const series = shownSeries(frame, undefined, "RangeBarChart");
  const parts = ["low", "high", "marker"] as const;
  const { values, reveal } = useChartMotion(
    parts.flatMap((part) =>
      series.map(({ index }) =>
        visible.map((row) => {
          const at = frame.y(ranges[index]?.[part][row] ?? Number.NaN);
          // Zero has no place on an axis of powers.
          return Number.isNaN(at) ? null : at;
        }),
      ),
    ),
    {
      ref: frame.plotRef,
      series: parts.flatMap((part) => series.map(({ key }) => `${part} ${key}`)),
      keys: visible.map((row) => frame.ids[row] as string),
      animate: frame.animate,
    },
  );
  const count = Math.max(1, series.length);
  const line = shape === "line";

  const barOf = (item: ChartSeriesView, s: number, row: number, i: number): ReactNode => {
    const { from: left, to: right } = frame.extent(row);
    const band = right - left;
    /** The width of the stretch that this bar has, in the plot's own unit. */
    const room = `${round(band / count)}cqi`;
    const own = `min(${percent((band * (upright ? 0.7 : 0.75)) / count)}, ${thickest[orientation]} + 2px)`;
    const thick = `calc(${own} - 2px)`;
    const place = s - (count - 1) / 2;
    const center = percent((left + right) / 2);
    const at = place ? `calc(${center} + ${place} * ${own})` : center;
    /** Puts a mark on the bar's middle line, at a place along the value axis. */
    const along = (value: number): CSSProperties => ({
      ...colorOf(item.color),
      ...(upright ? { left: at, top: percent(value) } : { top: at, left: percent(value) }),
    });
    const common = { "data-series": item.key };
    const faded = item.dimmed && "opacity-20";

    const placed = parts.map((_, part) => values[part * series.length + s]?.[i] ?? null);
    const [low = null, high = null, marker = null] = placed;
    const range = ranges[item.index];
    const known = low !== null && high !== null;
    const outside =
      marker !== null &&
      (!known || marker < Math.min(low, high) - 1e-6 || marker > Math.max(low, high) + 1e-6);
    const dot = outside ? (
      <span
        {...common}
        data-slot={`${slot}-marker`}
        data-outside=""
        className={cn(
          "absolute size-2 rounded-full bg-foreground ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
          middle,
          faded,
        )}
        style={along(marker)}
      />
    ) : null;
    if (!known) {
      // The row stays, and says why it has no bar. Upright, several of them have no room for it, but all as one.
      const none = ({ index }: ChartSeriesView) =>
        spanOf(ranges[index] as PlacedRange, row) === null;
      const says = upright && count > 1 ? s === 0 && series.every(none) : none(item);
      return (
        <>
          {says ? (
            <span
              data-slot={`${slot}-missing`}
              className={cn(
                "absolute text-muted-foreground",
                upright
                  ? "bottom-1 -translate-x-1/2 truncate"
                  : "left-1 -translate-y-1/2 whitespace-nowrap",
              )}
              style={upright ? { left: center, maxWidth: percent(band) } : { top: at }}
            >
              <bdi data-slot={`${slot}-missing-text`}>{frame.noValueLabel}</bdi>
            </span>
          ) : null}
          {dot}
        </>
      );
    }

    // A chart that draws itself in opens its bars from their middles.
    const half = (low + high) / 2;
    const [from, to] = [half + (low - half) * reveal, half + (high - half) * reveal];
    const first = Math.min(from, to);
    const length = Math.abs(to - from);
    const equal = range?.low[row] === range?.high[row];
    const inside = labels === "inside" && !line && !equal;
    const ends = equal ? [range?.high[row]] : [range?.low[row], range?.high[row]];
    // What a dot takes up beyond the end that it stands for.
    const dotted = line
      ? "5px"
      : !equal
        ? "0px"
        : upright
          ? `min(${round((band * 0.35) / count)}cqi, 1.25rem)`
          : "0.625rem";
    return (
      <>
        <span
          {...common}
          data-slot={`${slot}-bar`}
          data-equal={equal ? "" : undefined}
          className={cn(
            "absolute [print-color-adjust:exact]",
            line
              ? "bg-(--chart-color) forced-colors:bg-[CanvasText]"
              : cn(item.fill, "forced-colors:border forced-colors:border-[CanvasText]"),
            line || equal || shape === "capsule"
              ? "rounded-full"
              : "rounded-[calc(var(--radius)/4)]",
            // No range is a round dot, and not a bar that can't be seen.
            equal ? middle : upright ? "-translate-x-1/2" : "-translate-y-1/2",
            equal && line && "size-2.5",
            faded,
          )}
          style={{
            ...along(first),
            ...(equal
              ? line
                ? undefined
                : { [upright ? "width" : "height"]: thick, aspectRatio: 1 }
              : {
                  [upright ? "width" : "height"]: line ? 4 : thick,
                  [upright ? "height" : "width"]: percent(length),
                  [upright ? "minHeight" : "minWidth"]: 2,
                }),
          }}
        />
        {line && !equal
          ? [from, to].map((end, n) => (
              <span
                {...common}
                // biome-ignore lint/suspicious/noArrayIndexKey: the two ends
                key={n}
                data-slot={`${slot}-end`}
                className={cn(
                  "absolute size-2.5 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
                  middle,
                  faded,
                )}
                style={along(end)}
              />
            ))
          : null}
        {marker === null || outside ? null : (
          <span
            {...common}
            data-slot={`${slot}-marker`}
            className={cn(
              "absolute [print-color-adjust:exact]",
              middle,
              upright ? "h-0.5" : "w-0.5",
              // On a tint, a pattern or a thin line the card's colour wouldn't be seen.
              item.index % 8 === 0 && !line
                ? "bg-card forced-colors:bg-[Canvas]"
                : "bg-foreground forced-colors:bg-[CanvasText]",
              line && (upright ? "w-3.5" : "h-3.5"),
              faded,
            )}
            style={{
              ...along(half + (marker - half) * reveal),
              ...(line ? undefined : { [upright ? "width" : "height"]: thick }),
            }}
          />
        )}
        {dot}
        {labels === "none"
          ? null
          : ends.map((end, n) => {
              const target = n === ends.length - 1 ? to : from;
              const other = target === to ? from : to;
              const text = end === undefined || end === null ? "" : words.short(end);
              // The label of a dot stands above it, or to its right.
              const back = equal ? upright : target < other;
              if (!upright && !inside) {
                return (
                  <EndLabel
                    // biome-ignore lint/suspicious/noArrayIndexKey: the two ends
                    key={n}
                    at={at}
                    to={target}
                    length={length}
                    back={back}
                    dotted={dotted}
                    line={line}
                  >
                    {text}
                  </EndLabel>
                );
              }
              return (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: the two ends
                  key={n}
                  data-slot={`${slot}-end-place`}
                  className="absolute inset-0"
                  style={inside ? undefined : { translate: `0 calc(${dotted} * ${back ? -1 : 1})` }}
                >
                  <ChartBarLabel
                    at={at}
                    // Each has its half of the bar, or two that don't both fit would lie on each other.
                    from={inside ? half : equal ? target + 0.001 : other}
                    to={target}
                    text={text}
                    placement={inside ? "inside" : "outside"}
                    room={room}
                  />
                </span>
              );
            })}
      </>
    );
  };

  return (
    <div data-slot={`${slot}-bars`} dir="ltr" aria-hidden="true" className="absolute inset-0">
      {visible.flatMap((row, i) =>
        series.map((item, s) => (
          <Fragment key={`${frame.ids[row]} ${row} ${item.key}`}>{barOf(item, s, row, i)}</Fragment>
        )),
      )}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function RangeBarChart(
  {
    data: given,
    index,
    lowKey,
    highKey,
    marker,
    ranges: several,
    orientation = "horizontal",
    labels = "ends",
    shape = "bar",
    sort = "none",
    valueScale = "linear",
    baseline = "data",
    rangeLabel = "Range",
    lowLabel = "Low",
    highLabel = "High",
    spanLabel = "Span",
    rangeSummary = "{series}: from {low} at {lowAt} to {high} at {highAt}, widest at {widestAt}.",
    size = "md",
    format,
    locale: givenLocale,
    timeZone = "UTC",
    indexLabel,
    noValueLabel = "No data",
    legend,
    text,
    children,
    idKey,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const times = valueScale === "time";
  const fields: readonly RangeBarChartRange[] =
    several ??
    (lowKey === undefined || highKey === undefined
      ? []
      : [{ key: "range", label: rangeLabel, low: lowKey, high: highKey, marker }]);
  // Sorted before anything else, so that the drawing, the arrow keys and the table have one order.
  const rows = sortedRows(readRanges(given, fields, times, timeZone)[0], given.length, sort);
  const data = rows.map((row) => given[row] as object);
  const ranges = readRanges(data, fields, times, timeZone);
  const names = data.map((row) => labelOf(row, index));

  const all = ranges.flatMap(({ low, high, marker: at }) => [...low, ...high, ...at]);
  const words = rangeWords(
    all,
    ranges.flatMap((range) => data.map((_, row) => spanOf(range, row))),
    { times, timeZone, locale, format },
  );
  const written = (value: number | null | undefined) =>
    value === null || value === undefined ? noValueLabel : words.write(value);
  const between = text?.between ?? "{from} to {to}";

  const details = (row: number, shown: readonly number[]) =>
    shown.flatMap((s): ChartGivenDetail[] => {
      const [field, range] = [fields[s], ranges[s]];
      if (!field || !range) return [];
      const [low, high, at] = [range.low[row], range.high[row], range.marker[row]];
      const span = spanOf(range, row);
      return [
        {
          key: field.key,
          label: field.label,
          value: span,
          text:
            span === null
              ? noValueLabel
              : span === 0
                ? written(low)
                : fillTemplate(between, { from: written(low), to: written(high) }),
          series: s,
        },
        ...(field.marker
          ? [
              {
                key: `${field.key} marker`,
                label: field.marker.label,
                value: at ?? null,
                text: written(at),
              },
            ]
          : []),
      ];
    });

  const summarize = (shown: readonly number[]) =>
    shown
      .flatMap((s) => {
        const range = ranges[s];
        const known = data.flatMap((_, row) => (range && spanOf(range, row) !== null ? [row] : []));
        if (!range || known.length === 0) return [];
        const first = (by: RangeBarSort) =>
          sortedRows(range, data.length, by).find((row) => spanOf(range, row) !== null) as number;
        const [low, high, widest] = [first("low"), first("high"), first("span")];
        return fillTemplate(rangeSummary, {
          series: fields[s]?.label ?? "",
          low: written(range.low[low]),
          lowAt: names[low] ?? "",
          high: written(range.high[high]),
          highAt: names[high] ?? "",
          widest: words.length(spanOf(range, widest) ?? 0),
          widestAt: names[widest] ?? "",
        });
      })
      .join(" ");

  const column = (field: RangeBarChartRange, label: string) =>
    fields.length > 1 ? `${field.label}: ${label}` : label;
  const table = {
    head: [
      indexLabel ?? index,
      ...fields.flatMap((field) =>
        [lowLabel, highLabel, spanLabel, ...(field.marker ? [field.marker.label] : [])].map(
          (label) => column(field, label),
        ),
      ),
    ],
    rows: names.map((header, row) => ({
      header,
      cells: ranges.flatMap((range, s) => {
        const span = spanOf(range, row);
        return [
          written(range.low[row]),
          written(range.high[row]),
          span === null ? noValueLabel : words.length(span),
          ...(fields[s]?.marker ? [written(range.marker[row])] : []),
        ];
      }),
    })),
  };

  // What the ticks are is said once for each name that they have.
  const markers = fields.filter(
    ({ marker: own }, s) =>
      own && fields.findIndex((other) => other.marker?.label === own.label) === s,
  );

  const named = legend !== false && markers.length > 0;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="range-bar-chart"
      data={data}
      index={index as never}
      idKey={idKey as never}
      series={fields.map(({ key, label, color }) => ({ key: key as never, label, color }))}
      values={ranges.map((range) =>
        range.high.map((high, row) => (spanOf(range, row) === null ? null : high)),
      )}
      spans={(shown) =>
        shown.map((s) =>
          data.map((_, row) => {
            const range = ranges[s];
            return range && spanOf(range, row) !== null
              ? { from: range.low[row] as number, to: range.high[row] as number }
              : null;
          }),
        )
      }
      reach={[
        ...ranges.flatMap((range) => range.marker.filter((value) => value !== null)),
        // Room for the texts at the outermost ends. Upright they need little, which the axis has anyway.
        ...(labels === "ends" && orientation === "horizontal"
          ? paddedEnds(all, valueScale, timeZone)
          : []),
      ]}
      mode="band"
      orientation={orientation}
      rowHeight={
        // Texts at the ends of several bars need a line of their own each, and the ticks' names some room above.
        Math.max(rowHeights[size], fields.length * (labels === "none" ? 0.875 : 1.125) + 0.75) +
        (named ? 1.25 / Math.max(1, data.length) : 0)
      }
      valueScale={valueScale}
      baseline={baseline}
      swatch={shape === "line" ? "line" : "bar"}
      details={details}
      table={table}
      summaryText={summarize}
      size={size}
      format={format}
      locale={givenLocale}
      timeZone={timeZone}
      indexLabel={indexLabel}
      noValueLabel={noValueLabel}
      legend={legend}
      text={text}
    >
      {named ? (
        <div
          data-slot="range-bar-chart-markers"
          aria-hidden="true"
          className="flex flex-wrap gap-x-4 gap-y-1 pb-1 text-muted-foreground [grid-area:above]"
          // Below the legend, which begins with the row names and not with the plot.
          style={{ marginLeft: "calc(-1 * var(--chart-gutter))" }}
        >
          {markers.map(({ key, marker: own }) => (
            <span
              key={key}
              data-slot="range-bar-chart-marker-name"
              className="flex items-center gap-1.5"
            >
              <span
                data-slot="range-bar-chart-marker-sample"
                className="h-3 w-0.5 shrink-0 bg-foreground [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
              />
              {own?.label}
            </span>
          ))}
        </div>
      ) : null}
      <ChartPlot>
        <Bars ranges={ranges} shape={shape} labels={labels} words={words} />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Bars that float between a start and an end, such as pay bands, shifts or the coldest and the warmest of a month. */
export const RangeBarChart = Chart as unknown as <
  T extends object,
  V extends ValueScaleKind = "linear",
>(
  props: RangeBarChartProps<T, V> & RefAttributes<HTMLElement>,
) => ReactElement;
