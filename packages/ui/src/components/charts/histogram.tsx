"use client";

import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { stackValues } from "../../lib/chart-shapes.js";
import { type Bin, bins as binsOf, percentile } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import type { ChartSeries, LabelKey, NumericKey, Point } from "../../lib/chart-utils.js";
import {
  describeGroup,
  type GroupFacts,
  groupFacts,
  measuredFormat,
  measuredOptions,
  shapeOf,
  sharedBandwidth,
  smoothCurve,
  tellGroups,
  type ValueGroup,
  valueGroups,
} from "../../lib/density-chart-groups.js";
import { ChartAnnotations } from "./chart-annotations.js";
import { ChartBars } from "./chart-bars.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartPath } from "./chart-lines.js";

/** A range with how many values fall into it. */
export type HistogramRange = Bin;
export type HistogramMarker = "median" | "mean";

/** The measured values themselves, which the chart counts. */
export interface HistogramValues<T extends object = object> {
  /** One row for each measured value, in any order. */
  data: readonly T[];
  /** The field with the values. */
  valueKey: NumericKey<T>;
  /** The field that says which group a row belongs to. Each group gets bars of its own. */
  groupKey?: LabelKey<T> | undefined;
  /** Which groups show, in which order, with their names and colours. Default all, as they first appear. */
  series?: readonly ChartSeries[] | undefined;
  ranges?: undefined | undefined;
}

/** Or ranges that are counted already, such as by a database. */
export interface HistogramRanges {
  /** The ranges with their counts, instead of `data`. Their widths may differ. */
  ranges: readonly HistogramRange[];
  data?: undefined | undefined;
  valueKey?: undefined | undefined;
  groupKey?: undefined | undefined;
  series?: readonly ChartSeries[] | undefined;
}

export interface HistogramBaseProps
  extends Omit<
    ChartBaseProps<object>,
    "value" | "defaultValue" | "onValueChange" | "idKey" | "rowWidth" | "indexLabel"
  > {
  /** About how many bars, so that their edges stay round. Default as many as suit the values. */
  bins?: number | "auto" | undefined;
  /** How wide each range is, in the unit of the values. It goes before `bins`. */
  binWidth?: number | undefined;
  /** Where the ranges begin and end, also of different widths. It goes before both. */
  edges?: readonly number[] | undefined;
  /** Where the first range begins and the last one ends. What lies beyond is left out, and counted in the summary. */
  min?: number | undefined;
  max?: number | undefined;
  /**
   * What the height says: how many values, their share of the group, or how closely they lie. Ranges of different widths are
   * always drawn as "density", because a wide one of the same count would look like more. Default "count".
   */
  measure?: "count" | "percent" | "density" | undefined;
  /** Two groups through each other, or any number on one another. Default "overlaid". */
  layout?: "overlaid" | "stacked" | undefined;
  /** Adds the smooth curve of the values. Default false. */
  curve?: boolean | undefined;
  /** Marks these values of every group. Default none. */
  markers?: readonly HistogramMarker[] | undefined;
  /** The names of the markers. Default "Median" and "Mean". */
  markerLabels?: Partial<Record<HistogramMarker, string>> | undefined;
  /** What the values are, written below the axis. */
  valueLabel?: string | undefined;
  /** What is counted: the line of the tooltip and the table's column where there is one group. Default "Values". */
  countLabel?: string | undefined;
  /** The header of the table's columns with the shares. Default "Share". */
  shareLabel?: string | undefined;
  /** The header of the table's first column. Default "Range". */
  rangeLabel?: string | undefined;
  /** A range that its upper end doesn't belong to. Default "{from} to under {to}". */
  underText?: string | undefined;
  /** What the summary says of the values beyond `min` and `max`. Default "{count} more outside the range shown.". */
  outsideText?: string | undefined;
  /** The summary of `ranges`. Default "{count} values, most of them in {range}.". */
  rangesText?: string | undefined;
  /** The sentence about a group in the summary. Default how many values it has, its median and its middle half. */
  groupText?: ((facts: GroupFacts) => string) | undefined;
}

export type HistogramOwnProps<T extends object = object> = HistogramBaseProps &
  (HistogramValues<T> | HistogramRanges);

export type HistogramProps<T extends object = object> = HistogramOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = HistogramBaseProps &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    data?: readonly object[] | undefined;
    valueKey?: string | undefined;
    groupKey?: string | undefined;
    series?: readonly ChartSeries[] | undefined;
    ranges?: readonly HistogramRange[] | undefined;
  };

/** About how many steps the value axis has, as every chart's. */
const steps = { sm: 3, md: 4, lg: 6 } as const;
const markerNames = { median: "Median", mean: "Mean" } as const;
const sum = (values: readonly number[]) => values.reduce((all, value) => all + value, 0);
const markerAt = ({ values }: ValueGroup, marker: HistogramMarker) =>
  marker === "mean" ? sum(values) / values.length : percentile(values, 50);

/** A limit, or none where it is no number. */
const limit = (at: number | undefined) => (Number.isFinite(at) ? at : undefined);

/** Ranges as a database hands them over: in order, and without those that aren't any. None where nothing was counted. */
function usable(ranges: readonly HistogramRange[]): Bin[] {
  const known = ranges
    .filter(({ from, to }) => Number.isFinite(from) && Number.isFinite(to) && to > from)
    .map(({ from, to, count }) => ({ from, to, count: Math.max(0, count || 0) }))
    .sort((a, b) => a.from - b.from);
  return known.some(({ count }) => count > 0) ? known : [];
}

/** How many steps an axis of counts takes, where about `steps` would be half a value or two and a half apart. */
function wholeSteps(highest: number, steps: number) {
  const step = highest / steps;
  return step < 1 ? Math.ceil(highest) : step > 2 && step <= 2.5 ? Math.ceil(highest / 2) : steps;
}

interface Curve {
  /** The key of its series, or none for one through all of them. */
  key: string | undefined;
  points: readonly Point[];
}
interface Mark {
  key: string;
  at: number;
  label: string;
}

/** What stands over the bars. A group that is switched off takes its curve and its markers along. */
function Over({ curves, marks }: { curves: readonly Curve[]; marks: readonly Mark[] }) {
  const frame = useChartFrame("Histogram");
  const { indexScale, y } = frame;
  const shown = shownSeries(frame, undefined, "Histogram").map(({ key }) => key);
  const isWhole = shown.length === frame.series.length;
  const items = marks
    .filter(({ key }) => shown.includes(key))
    .map(({ at, label }) => ({ type: "line", axis: "index", at, label }) as const);
  return (
    <>
      {curves.map(({ key, points }) =>
        // One through all groups is wrong for a part of them.
        key === undefined && !isWhole ? null : (
          <ChartPath
            key={key ?? ""}
            series={key || undefined}
            // In front of bars of its own colour a line needs another one.
            color={shown.length > 1 && key ? undefined : "var(--foreground)"}
            points={points.map((point) => ({ x: indexScale.at(point.x), y: y(point.y) }))}
          />
        ),
      )}
      {items.length > 0 ? <ChartAnnotations items={items} /> : null}
    </>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function Histogram(
  {
    data = [],
    valueKey = "",
    groupKey,
    series: given,
    ranges,
    bins = "auto",
    binWidth,
    edges: givenEdges,
    min: givenMin,
    max: givenMax,
    measure: wished = "count",
    layout = "overlaid",
    curve = false,
    markers = [],
    markerLabels,
    valueLabel,
    countLabel = "Values",
    shareLabel = "Share",
    rangeLabel = "Range",
    underText = "{from} to under {to}",
    outsideText = "{count} more outside the range shown.",
    rangesText = "{count} values, most of them in {range}.",
    groupText = describeGroup,
    format,
    axisFormat,
    locale: givenLocale,
    text,
    indexAxis,
    valueAxis,
    size = "md",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const [min, max] = [limit(givenMin), limit(givenMax)];
  const edges = givenEdges?.filter(Number.isFinite);
  const locale = useFormatLocale(givenLocale);
  const names = groupKey === undefined ? undefined : given?.map(({ key }) => key);
  const groupsWithin = (low?: number, high?: number) =>
    valueGroups(data, valueKey, groupKey, {
      ...(low === undefined ? {} : { min: low }),
      ...(high === undefined ? {} : { max: high }),
      names,
    });
  // The outer edges are limits, too.
  const [first = min, last = max] = edges?.length
    ? [Math.min(...edges), Math.max(...edges)]
    : [min, max];
  const groups: readonly ValueGroup[] = ranges
    ? [{ name: "", values: [] }]
    : groupsWithin(first, last);
  const all = groups.flatMap(({ values }) => values);
  const outside =
    ranges || (first === undefined && last === undefined)
      ? 0
      : sum(groupsWithin().map(({ values }) => values.length)) - all.length;

  const whole = ranges
    ? usable(ranges)
    : all.length === 0
      ? []
      : edges?.length
        ? binsOf(all, { edges })
        : binWidth !== undefined && binWidth > 0
          ? binsOf(all, { width: binWidth, min, max })
          : binsOf(all, { count: bins === "auto" ? undefined : bins, min, max });
  const counted = ranges
    ? [whole]
    : groups.map(({ values }) => (whole.length > 0 ? binsOf(values, { edges: whole }) : []));
  const sizes = counted.map((list) => sum(list.map(({ count }) => count)));
  const total = sum(sizes);

  const widths = whole.map(({ from, to }) => to - from);
  const [width = 1] = widths;
  const isUneven = widths.some((each) => Math.abs(each - width) > width * 1e-6);
  const measure = isUneven ? "density" : wished;
  const stacked = layout === "stacked" && groups.length > 1;
  /** What the height of `count` values of a group is, in a range as wide as `size`. */
  const heightOf = (count: number, size: number, group: number) => {
    if (measure === "count") return count;
    // On one another the bars of all groups make up the whole.
    const share = count / ((stacked ? total : sizes[group]) || 1);
    return measure === "percent" ? share : share / size;
  };
  const heights = counted.map((list, group) =>
    list.map(({ count }, row) => heightOf(count, widths[row] as number, group)),
  );

  let curves: Curve[] = [];
  if (curve && !isUneven) {
    const lines: readonly ValueGroup[] = stacked
      ? [{ name: "", values: [...all].sort((a, b) => a - b) }]
      : groups;
    const bandwidth = sharedBandwidth(lines);
    curves = lines.flatMap((group, i) => {
      if (shapeOf(group) !== "curve") return [];
      const points = smoothCurve(group, {
        ...(first === undefined ? {} : { min: first }),
        ...(last === undefined ? {} : { max: last }),
        from: whole[0]?.from as number,
        to: whole[whole.length - 1]?.to as number,
        bandwidth,
        points: 240,
      });
      // The area under a curve is 1. As much as the bars have in all makes the two one picture.
      const size = heightOf(group.values.length, 1, i) * (measure === "density" ? 1 : width);
      return {
        key: stacked ? undefined : group.name,
        points: points.map(({ x, y }) => ({ x, y: y * size })),
      };
    });
  }

  const reach = curves.flatMap(({ points }) => points.map(({ y }) => y));
  // Bars on one another reach as high as all of them together.
  const tops = stacked ? whole.map((_, row) => sum(heights.map((list) => list[row] ?? 0))) : [];
  const highest = [...heights.flat(), ...tops, ...reach].reduce((a, b) => Math.max(a, b), 0);

  const known = ranges ? whole.flatMap(({ from, to }) => [from, to]) : all;
  // An edge such as 2.5 between whole numbers is written out, and so is a median.
  const write = measuredFormat(known, locale, format);
  // Whole numbers with a bar each: the bar is around its number, which is then its name.
  const isSingle =
    !ranges &&
    width === 1 &&
    !isUneven &&
    whole.every(({ from }) => Math.abs(from % 1) === 0.5) &&
    all.every(Number.isInteger);
  const nameOf = (row: number) => {
    const { from, to } = whole[row] as Bin;
    if (isSingle) return write.format(from + 0.5);
    const words = { from: write.format(from), to: write.format(to) };
    return row < whole.length - 1
      ? fillTemplate(underText, words)
      : fillTemplate(text?.between ?? "{from} to {to}", words);
  };

  const named = (group: number) => {
    const key = (groups[group] as ValueGroup).name;
    const own = groupKey === undefined ? given?.[0] : given?.[group];
    return { key, label: own?.label ?? key, color: own?.color };
  };
  const series = groups.map((_, group) => named(group));
  const several = groups.length > 1;
  const marks = groups.flatMap((group, i) =>
    group.values.length === 0
      ? []
      : markers.map((marker): Mark => {
          const name = markerLabels?.[marker] ?? markerNames[marker];
          return {
            key: group.name,
            at: markerAt(group, marker) as number,
            label: several ? `${series[i]?.label}: ${name}` : name,
          };
        }),
  );

  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const shareText = (group: number, row: number) =>
    percent.format((counted[group]?.[row]?.count ?? 0) / (sizes[group] || 1));
  const fullest = whole.reduce(
    (best, bin, row) => (bin.count > (whole[best]?.count ?? 0) ? row : best),
    0,
  );

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="histogram"
      data={whole.map(({ from, to }) => ({ middle: (from + to) / 2 }))}
      index="middle"
      indexScale="number"
      extents={whole.map(({ from, to }) => [from, to] as const)}
      indexTicks={
        isSingle
          ? whole.map(({ from }) => from + 0.5)
          : [...new Set(whole.flatMap(({ from, to }) => [from, to]))]
      }
      indexFormat={axisFormat ?? measuredOptions(known, locale, format)}
      mode="band"
      swatch="bar"
      series={series as never}
      values={heights}
      stacked={stacked}
      spans={
        stacked ? (shown) => stackValues(shown.map((group) => heights[group] ?? [])) : undefined
      }
      reach={reach}
      levelFormat={measure === "percent" ? { style: "percent" } : undefined}
      axisFormat={measure === "percent" ? { style: "percent" } : undefined}
      locale={givenLocale}
      text={text}
      indexAxis={{ ...(valueLabel ? { title: valueLabel } : {}), ...indexAxis }}
      // How closely values lie is a number that says nothing to people. Its shape does.
      valueAxis={{
        hidden: measure === "density",
        ...(measure === "count" ? { ticks: wholeSteps(highest, steps[size]) } : {}),
        ...valueAxis,
      }}
      size={size}
      rowText={nameOf}
      details={(row, shown) =>
        shown.map((group) => {
          const count = counted[group]?.[row]?.count ?? 0;
          const { key, label } = named(group);
          return {
            key,
            label: several ? label : label || countLabel,
            value: count,
            text: number.format(count),
            note: shareText(group, row),
            series: several ? group : undefined,
          };
        })
      }
      summaryText={(shown) =>
        [
          ranges
            ? whole.length > 0 &&
              fillTemplate(rangesText, { count: number.format(total), range: nameOf(fullest) })
            : tellGroups(
                shown.map((group) =>
                  groupFacts(
                    named(group).label,
                    groups[group] as ValueGroup,
                    (value) => write.format(value),
                    locale,
                  ),
                ),
                groupText,
                text?.more,
              ),
          ...(outside > 0 ? [fillTemplate(outsideText, { count: number.format(outside) })] : []),
        ]
          .filter(Boolean)
          .join(" ")
      }
      table={{
        head: [
          rangeLabel,
          ...series.flatMap(({ label }) =>
            several ? [label, `${label}: ${shareLabel}`] : [label || countLabel, shareLabel],
          ),
        ],
        rows: whole.map((_, row) => ({
          header: nameOf(row),
          cells: groups.flatMap((_, group) => [
            number.format(counted[group]?.[row]?.count ?? 0),
            shareText(group, row),
          ]),
        })),
      }}
    >
      <ChartPlot>
        <ChartBars
          barSize="full"
          layout={stacked ? "stacked" : "overlaid"}
          fill={several ? (stacked ? "pattern" : "soft") : "solid"}
        />
        <Over curves={curves} marks={marks} />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** How values are spread: a bar for each range, as high as the values that fall into it. */
export const Histogram = Chart as unknown as <T extends object>(
  props: HistogramProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
