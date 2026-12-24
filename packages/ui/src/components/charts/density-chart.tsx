"use client";

import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { centredInside, longestText } from "../../lib/chart-axis-math.js";
import { sampleLine } from "../../lib/chart-sampling.js";
import { valueScale } from "../../lib/chart-scales.js";
import { cumulativeShare, percentile } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  type LabelKey,
  type NumericKey,
  type Point,
  round,
} from "../../lib/chart-utils.js";
import {
  axisPlaces,
  describeGroup,
  type GroupFacts,
  groupFacts,
  levelAt,
  measuredFormat,
  shapeOf,
  sharedBandwidth,
  shareWithin,
  smoothCurve,
  tellGroups,
  type ValueGroup,
  valueGroups,
} from "../../lib/density-chart-groups.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartPath } from "./chart-lines.js";

/** A value that is marked on each curve. "p95" is the one that 95% of the values are at or below. */
export type DensityChartMarker = "median" | "mean" | "p90" | "p95" | "p99";

export interface DensityChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "value" | "defaultValue" | "onValueChange" | "idKey" | "rowWidth" | "indexLabel"
  > {
  /** One row for each measured value, in any order. */
  data: readonly T[];
  /** The field with the values. */
  valueKey: NumericKey<T>;
  /** The field that says which group a row belongs to. Each group gets a curve. */
  groupKey?: LabelKey<T> | undefined;
  /** Which groups show, in which order, with their names and colours. Default all, as they first appear. */
  series?: readonly ChartSeries[] | undefined;
  /** How the values are spread, or the share that is at or below each value. Default "density". */
  type?: "density" | "cumulative" | undefined;
  /** The width of smoothing in the unit of the values, for all curves. Default "auto". */
  bandwidth?: number | "auto" | undefined;
  /** Limits that no value can pass, such as 0 for a time. Curves end there, and values beyond are left out. */
  min?: number | undefined;
  max?: number | undefined;
  /** Curves of equal area, or an area that follows the number of values. Default "each". */
  normalize?: "each" | "count" | undefined;
  /** Tints what is under a density curve. Default true. */
  fill?: boolean | undefined;
  /** A small tick for each value along the axis. Default false. */
  rug?: boolean | undefined;
  /** Marks these values on every curve. Default none. */
  markers?: readonly DensityChartMarker[] | undefined;
  /** What the values are, written below the axis. */
  valueLabel?: string | undefined;
  /** The line of the tooltip when there is one curve. Default "Share of values". */
  shareLabel?: string | undefined;
  /** What the tooltip of a cumulative chart begins with. Default "At or below {value}". */
  belowText?: string | undefined;
  /** The names of the markers. Default "Median", "Mean", "p90", "p95" and "p99". */
  markerLabels?: Partial<Record<DensityChartMarker, string>> | undefined;
  /** The columns of the hidden table. Default "5th percentile" and so on, and "Median". */
  percentileText?: ((percent: number) => string) | undefined;
  /** The header of the table's first column. Default "Group". */
  groupLabel?: string | undefined;
  /** The sentence about a group in the summary. Default how many values it has, its median and its middle half. */
  groupText?: ((facts: GroupFacts) => string) | undefined;
}

export type DensityChartProps<T extends object = object> = DensityChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<DensityChartOwnProps<object>, "valueKey" | "groupKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    valueKey: string;
    groupKey?: string | undefined;
  };

const markerNames = { median: "Median", mean: "Mean", p90: "p90", p95: "p95", p99: "p99" } as const;
const percents = [5, 10, 25, 50, 75, 90, 95, 99] as const;
const ordinal = (percent: number) => (percent === 50 ? "Median" : `${percent}th percentile`);

const average = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;
const markerAt = ({ values }: ValueGroup, marker: DensityChartMarker) =>
  marker === "mean"
    ? average(values)
    : (percentile(values, marker === "median" ? 50 : Number(marker.slice(1))) as number);

/** The height of a plot about, for the room above the curves that the markers' names need. */
const heights = { sm: 112, md: 200, lg: 320 } as const;
/** So many rows of names there are. A marker that finds no room in them keeps its line, and the table has its number. */
const lanes = { sm: 2, md: 4, lg: 6 } as const;
/** The narrowest plot that markers' names are laid out for, in pixels: that of a phone. */
const NARROW = 260;

interface Curve {
  group: ValueGroup;
  shape: "ticks" | "line" | "curve";
  /** Its points in values. */
  points: readonly Point[];
}

interface Marker {
  key: string;
  /** The place of its series. */
  series: number;
  text: string;
  x: number;
  y: number;
  /** Names that would touch stand in different rows. Null without room for the name. */
  lane: number | null;
}

/** A small tick for each value. Those that would fall into one are one. */
function Rug({ values, item, lane }: { values: readonly number[]; item: string; lane: number }) {
  const { slot, indexScale, series } = useChartFrame("DensityChart");
  const color = series.find(({ key }) => key === item)?.color ?? "";
  const places = [...new Set(values.map((value) => Math.round(indexScale.at(value) * 10) / 10))];
  return (
    <svg
      data-slot={`${slot}-rug`}
      data-series={item}
      aria-hidden="true"
      viewBox="0 0 100 1"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 h-1.5 w-full overflow-visible"
      style={{ ...colorOf(color), bottom: lane * 7 }}
    >
      <path
        data-slot={`${slot}-rug-ticks`}
        d={places.map((x) => `M${x} 0V1`).join("")}
        className="stroke-(--chart-color) [stroke-opacity:0.6] [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
      />
    </svg>
  );
}

function Marks({
  curves,
  markers,
  cumulative,
  fill,
  rug,
}: {
  curves: readonly Curve[];
  markers: readonly Marker[];
  cumulative: boolean;
  fill: boolean;
  rug: boolean;
}) {
  const frame = useChartFrame("DensityChart");
  const { slot, series, y } = frame;
  const base = y(0);
  const place = ({ x, y: level }: Point) => ({ x: frame.indexScale.at(x), y: y(level) });
  let lane = 0;
  return (
    <>
      <span
        data-slot={`${slot}-base`}
        aria-hidden="true"
        className="absolute inset-x-0 border-border border-t"
        style={{ top: `${round(base)}%` }}
      />
      {shownSeries(frame, undefined, "DensityChart").map(({ key, index }) => {
        const { shape, points } = curves[index] as Curve;
        return (
          <ChartPath
            key={key}
            series={key}
            points={points.map(place)}
            curve={cumulative ? "step" : "linear"}
            area={fill && !cumulative && shape === "curve" ? base : undefined}
          />
        );
      })}
      {shownSeries(frame, undefined, "DensityChart").map(({ key, index }) => {
        const { group, shape } = curves[index] as Curve;
        // Too few values for a curve are all there is to see.
        if (group.values.length === 0 || !(rug || (shape === "ticks" && !cumulative))) return null;
        return <Rug key={key} item={key} values={group.values} lane={lane++} />;
      })}
      {markers.map(({ key, series: of, text, x, y: level, lane: row }) => {
        const item = series[of];
        const at = place({ x, y: level });
        if (!item || item.hidden || !(at.x >= -1e-6 && at.x <= 100 + 1e-6)) return null;
        return (
          <span key={key} data-slot={`${slot}-marker`} aria-hidden="true">
            <span
              data-slot={`${slot}-marker-line`}
              data-series={item.key}
              className="absolute -translate-x-1/2 border-(--chart-color) border-s-[1.5px] border-dashed [print-color-adjust:exact] forced-colors:border-[CanvasText]"
              style={{
                ...colorOf(item.color),
                left: `${round(at.x)}%`,
                bottom: `${round(100 - base)}%`,
                // Up to its name above the curves. In a cumulative chart it ends on its curve, and the name stands below.
                top: cumulative ? `${round(at.y)}%` : row === null ? 0 : `${row + 1}rem`,
              }}
            />
            {cumulative ? (
              <span
                data-slot={`${slot}-marker-dot`}
                className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                style={{
                  ...colorOf(item.color),
                  left: `${round(at.x)}%`,
                  top: `${round(at.y)}%`,
                }}
              />
            ) : null}
            {row === null ? null : (
              <span
                data-slot={`${slot}-marker-name`}
                data-series={item.key}
                className="absolute flex h-4 items-center whitespace-nowrap rounded-xs bg-card/85 px-1 font-medium text-foreground [print-color-adjust:exact]"
                style={{
                  left: `${round(at.x)}%`,
                  translate: `${centredInside(at.x)} 0`,
                  [cumulative ? "bottom" : "top"]: `${row + (cumulative ? 0.25 : 0)}rem`,
                }}
              >
                <bdi>{text}</bdi>
              </span>
            )}
          </span>
        );
      })}
    </>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function DensityChart(
  {
    data,
    valueKey,
    groupKey,
    series: given,
    type = "density",
    bandwidth = "auto",
    min,
    max,
    normalize = "each",
    fill = true,
    rug = false,
    markers = [],
    valueLabel,
    shareLabel = "Share of values",
    belowText = "At or below {value}",
    markerLabels,
    percentileText = ordinal,
    groupLabel = "Group",
    groupText = describeGroup,
    size = "md",
    format,
    axisFormat,
    locale: givenLocale,
    text,
    indexAxis,
    valueAxis,
    grid,
    noValueLabel = "No data",
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const cumulative = type === "cumulative";
  const limits = {
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
  };
  const groups = valueGroups(data, valueKey, groupKey, {
    ...limits,
    names: groupKey === undefined ? undefined : given?.map(({ key }) => key),
  });
  const all = groups.flatMap(({ values }) => values);
  const width = cumulative
    ? undefined
    : bandwidth === "auto" || !(bandwidth > 0)
      ? sharedBandwidth(groups)
      : bandwidth;
  const places = axisPlaces(groups, width, limits);
  const [from = 0, to = 1] = [places[0], places[places.length - 1]];

  const largest = Math.max(...groups.map(({ values }) => values.length));
  const curves = groups.map((group): Curve => {
    const { values } = group;
    const shape = shapeOf(group);
    if (cumulative) {
      const steps = values.length === 0 ? [] : [{ x: from, y: 0 }, ...cumulativeShare(values)];
      const kept = sampleLine(steps, 500).map((i) => steps[i] as Point);
      return { group, shape, points: values.length === 0 ? [] : [...kept, { x: to, y: 1 }] };
    }
    if (shape !== "curve") return { group, shape, points: [] };
    const part = normalize === "count" ? values.length / largest : 1;
    const points = smoothCurve(group, { ...limits, bandwidth: width, from, to, points: 240 });
    return { group, shape, points: points.map(({ x, y }) => ({ x, y: y * part })) };
  });
  // Equal values are one line, as high as the highest curve.
  const peak = Math.max(0, ...curves.flatMap(({ points }) => points.map(({ y }) => y))) || 1;
  for (const curve of curves) {
    if (cumulative || curve.shape !== "line") continue;
    const x = curve.group.values[0] as number;
    curve.points = [
      { x, y: 0 },
      { x, y: peak },
    ];
  }

  // From the left, each name in the first row where it doesn't touch the one before.
  const ends: number[] = [];
  const placed = curves
    .flatMap(({ group, points, shape }, s) =>
      group.values.length === 0 || (!cumulative && shape !== "curve")
        ? []
        : markers.map((marker) => {
            const x = markerAt(group, marker);
            const y = cumulative ? shareWithin(group, x) : levelAt(points, x);
            const name = markerLabels?.[marker] ?? markerNames[marker];
            return { key: `${group.name} ${marker}`, series: s, text: name, x, y };
          }),
    )
    .sort((a, b) => a.x - b.x)
    .map((marker): Marker => {
      const half = longestText([marker.text]) * 3.5 + 6;
      const middle = ((marker.x - from) / (to - from || 1)) * NARROW;
      const start = Math.min(NARROW - 2 * half, Math.max(0, middle - half));
      let lane = ends.findIndex((end) => end <= start);
      if (lane < 0) lane = ends.length;
      if (lane >= lanes[size]) return { ...marker, lane: null };
      ends[lane] = start + 2 * half;
      return { ...marker, lane };
    });

  const write = measuredFormat(all, locale, format);
  const valueText = (value: number) => write.format(value);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  // What lies within one tick's width around a place: that says more than the height of the curve.
  const ticks = valueScale([], { min: from, max: to, ticks: { sm: 5, md: 6, lg: 8 }[size] }).ticks;
  const reach = ((ticks[1] ?? to) - (ticks[0] ?? from)) / 2;
  const around = (row: number) => {
    const at = places[row] as number;
    return [Math.max(at - reach, min ?? -Infinity), Math.min(at + reach, max ?? Infinity)] as const;
  };
  const shares = curves.map(({ group }) =>
    places.map((at, row) => {
      if (group.values.length === 0) return null;
      const [start, end] = around(row);
      return cumulative ? shareWithin(group, at) : shareWithin(group, end, start);
    }),
  );
  const named = (s: number) => {
    const key = (groups[s] as ValueGroup).name;
    const own = groupKey === undefined ? given?.[0] : given?.[s];
    return { key, label: own?.label ?? key, color: own?.color };
  };
  const series = groups.map((_, s) => named(s));
  const means = markers.includes("mean");

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="density-chart"
      data={places.map((at) => ({ at }))}
      index="at"
      indexScale="number"
      indexFormat={axisFormat ?? format}
      series={series as never}
      // Where the dots of the row one is on stand: on the curves.
      values={curves.map(({ group, points, shape }, s) =>
        cumulative
          ? (shares[s] as (number | null)[])
          : places.map((at) =>
              group.values.length === 0 ? null : shape === "curve" ? levelAt(points, at) : 0,
            ),
      )}
      max={cumulative ? 1 : peak * (1 + (ends.length * 18) / heights[size])}
      levelFormat={cumulative ? { style: "percent" } : undefined}
      axisFormat={cumulative ? { style: "percent" } : undefined}
      size={size}
      locale={givenLocale}
      text={text}
      noValueLabel={noValueLabel}
      indexAxis={{ ...(valueLabel ? { title: valueLabel } : {}), ...indexAxis }}
      valueAxis={{ hidden: !cumulative, ...valueAxis }}
      grid={{ lines: cumulative ? "value" : "none", ...grid }}
      rowText={(row) => {
        if (cumulative) return fillTemplate(belowText, { value: valueText(places[row] as number) });
        const [start, end] = around(row).map(valueText);
        return fillTemplate(text?.between ?? "{from} to {to}", {
          from: start as string,
          to: end as string,
        });
      }}
      details={(row, shown) =>
        shown.map((s) => {
          const value = shares[s]?.[row] ?? null;
          const { key, label } = named(s);
          return {
            key,
            label: groups.length > 1 || label ? label : shareLabel,
            value,
            text: value === null ? noValueLabel : percent.format(value),
            series: groups.length > 1 ? s : undefined,
          };
        })
      }
      summaryText={(shown) =>
        tellGroups(
          shown.map((s) => groupFacts(named(s).label, groups[s] as ValueGroup, valueText, locale)),
          groupText,
          text?.more,
        )
      }
      table={{
        head: [
          groupLabel,
          text?.values ?? "Values",
          ...percents.map(percentileText),
          ...(means ? [markerLabels?.mean ?? markerNames.mean] : []),
        ],
        rows: groups.map((group, s) => {
          const { values } = group;
          const cell = (value: number | null) => (value === null ? noValueLabel : valueText(value));
          return {
            header: named(s).label || valueLabel || valueKey,
            cells: [
              new Intl.NumberFormat(locale).format(values.length),
              ...percents.map((at) => cell(percentile(values, at))),
              ...(means ? [cell(values.length ? average(values) : null)] : []),
            ],
          };
        }),
      }}
    >
      <ChartPlot>
        <Marks curves={curves} markers={placed} cumulative={cumulative} fill={fill} rug={rug} />
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** How values are spread, as smooth curves, or the exact share that is at or below each value. */
export const DensityChart = Chart as unknown as <T extends object>(
  props: DensityChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
