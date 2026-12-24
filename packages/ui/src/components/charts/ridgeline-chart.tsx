"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useId,
  useRef,
} from "react";
import {
  type ChartFrameMark,
  type ChartFrameView,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import type { ChartCursorKey, ChartPointer } from "../../hooks/use-chart-cursor.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type ColorScale, colorSteps } from "../../lib/chart-color-scale.js";
import { sampleLine, type TimeKey } from "../../lib/chart-sampling.js";
import { type IndexScaleKind, valueScale } from "../../lib/chart-scales.js";
import { curvePath } from "../../lib/chart-shapes.js";
import { percentile } from "../../lib/chart-stats.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  colorOf,
  type LabelKey,
  type NumericKey,
  type Point,
  readValue,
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
import { ChartScaleLegend } from "./chart-scale-legend.js";

// Physical sides: right-full mr-(--chart-gutter) pr-3 text-right. The names stand before the plot, which runs from left to right on every page.

export interface RidgelineChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "size"
    | "legend"
    | "legendPlacement"
    | "hiddenSeries"
    | "defaultHiddenSeries"
    | "onHiddenSeriesChange"
    | "value"
    | "defaultValue"
    | "onValueChange"
    | "idKey"
    | "valueAxis"
    | "guide"
    | "rowWidth"
  > {
  /** One row for each measured value with `valueKey`, or one for each point along the axis with `series`. */
  data: readonly T[];
  /** The field that says which group a value belongs to; with `series` the one that names the points along the axis. */
  index: LabelKey<T> | TimeKey<T>;
  /** The field with the measured values. Each group becomes a curve of how they are spread. */
  valueKey?: NumericKey<T> | undefined;
  /** Finished curves in place of `valueKey`: one number field for each, from the top down. */
  series?: readonly ChartSeries<NumericKey<T>>[] | undefined;
  /** With `series`: points one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** How far the highest curve rises, in rows: with 1 it ends at the row above. Default 1.6. */
  overlap?: number | undefined;
  /** A tint of the row's colour, or steps of colour by the value on the axis, with their legend. Default "soft". */
  fill?: "soft" | "ramp" | undefined;
  /** One height scale for all curves, or each as high as it can be. Default "shared". */
  scale?: "shared" | "own" | undefined;
  /** Marks the median of each group. Default false. */
  median?: boolean | undefined;
  /** 1.25, 2 or 3rem for each row. The chart is as high as its rows need. Default "md". */
  rowHeight?: "sm" | "md" | "lg" | undefined;
  /** The width of smoothing in the unit of the values. All rows share one. Default "auto". */
  bandwidth?: number | "auto" | undefined;
  /** Limits that no measured value can pass, such as 0 for a time. */
  min?: number | undefined;
  max?: number | undefined;
  /** The colour of all rows, but for a series with one of its own. Any CSS colour. Default the first of the charts. */
  color?: string | undefined;
  /** What the values are, written below the axis. */
  valueLabel?: string | undefined;
  /** The columns of the hidden table for measured values. Default "5th percentile" and so on, and "Median". */
  percentileText?: ((percent: number) => string) | undefined;
  /** The sentence about a group in the summary. Default how many values it has, its median and its middle half. */
  groupText?: ((facts: GroupFacts) => string) | undefined;
  /** The sentence of the summary when each curve has a height of its own. */
  ownNote?: string | undefined;
}

export type RidgelineChartProps<T extends object = object> = RidgelineChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<RidgelineChartOwnProps<object>, "index" | "valueKey" | "series"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    valueKey?: string | undefined;
    series?: readonly ChartSeries[] | undefined;
  };

const rowHeights = { sm: 1.25, md: 2, lg: 3 } as const;
const percents = [5, 10, 25, 50, 75, 90, 95] as const;
const ordinal = (percent: number) => (percent === 50 ? "Median" : `${percent}th percentile`);

interface Ridge {
  key: string;
  label: string;
  color: string | undefined;
  /** The heights at the rows of the frame, in rows of the chart. Null is a gap. */
  heights: readonly (number | null)[];
  /** A curve with points of its own, by the value on the axis. Without it the heights are the curve. */
  curve?: readonly Point[] | undefined;
  /** Values that are drawn one by one, and equal ones as one line. */
  ticks?: readonly number[] | undefined;
  line?: number | undefined;
  median?: number | undefined;
}

/** The line of a ridge in pieces between its gaps, in percent of the plot. */
function runsOf(frame: ChartFrameView, { heights, curve }: Ridge, base: number): Point[][] {
  const at = (x: number, height: number | null) =>
    height === null || Number.isNaN(x) ? null : { x, y: frame.y(base + height) };
  const points = curve
    ? curve.map(({ x, y }) => at(frame.indexScale.at(x), y))
    : frame.order.map((row) => at(frame.x(row), heights[row] ?? null));
  const kept = sampleLine(
    points.map((point, i) => point ?? { x: i, y: null }),
    500,
  );
  const runs: Point[][] = [[]];
  for (const i of kept) {
    const point = points[i];
    if (point) runs.at(-1)?.push(point);
    else runs.push([]);
  }
  return runs.filter((run) => run.length > 0);
}

/** Measured curves have points enough to be drawn straight. A value alone between two gaps is an upright line. */
const lineOf = (runs: readonly Point[][], ridge: Ridge, level: number) =>
  runs
    .map((run) =>
      run.length === 1
        ? `M${round(run[0]?.x ?? 0)} ${level}V${round(run[0]?.y ?? 0)}`
        : curvePath(run, ridge.curve ? "linear" : "smooth"),
    )
    .join("");

/** Not `Math.max(…)`: that fails with more than about a hundred thousand numbers. */
const highestOf = (values: readonly number[], least: number) =>
  values.reduce((high, value) => Math.max(high, value), least);

const thin = "fill-none [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";

/** The ridges from the top down: each covers what the one behind lets hang into its row. */
function Ridges({ ridges, ramp }: { ridges: readonly Ridge[]; ramp: ColorScale | undefined }) {
  const frame = useChartFrame("RidgelineChart");
  const { slot, plotRef, animate, series, y } = frame;
  const id = useId();
  // For the entrance. A curve that is worked out anew has no points that could glide.
  const { reveal } = useChartMotion([], { ref: plotRef, series: [], keys: [], animate });
  const last = ridges.length - 1;
  return (
    <svg
      data-slot={`${slot}-ridges`}
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
      style={
        reveal < 1
          ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem -1rem)` }
          : undefined
      }
    >
      {ramp ? (
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
          {ramp.colors.flatMap((color, i) =>
            [i, i + 1].map((edge) => {
              const at = frame.indexScale.at(ramp.edges[edge]);
              return (
                <stop
                  key={edge - i ? `${color} end` : color}
                  offset={round(Math.min(1, Math.max(0, at / 100)))}
                  style={{ stopColor: color }}
                />
              );
            }),
          )}
        </linearGradient>
      ) : null}
      {ridges.map((ridge, i) => {
        const base = last - i;
        const level = round(y(base));
        const runs = runsOf(frame, ridge, base);
        const mark = (x: number, height: number) =>
          `M${round(frame.indexScale.at(x))} ${level}V${round(y(base + height))}`;
        const color = series[i]?.color ?? "";
        return (
          <g key={ridge.key} data-slot={`${slot}-ridge`} style={colorOf(color)}>
            <path
              data-slot={`${slot}-base`}
              d={`M0 ${level}H100`}
              className="stroke-border [vector-effect:non-scaling-stroke]"
            />
            <path
              data-slot={`${slot}-fill`}
              data-series={ridge.key}
              d={runs
                .map(
                  (run) =>
                    `${lineOf([run], ridge, level)}L${round(run.at(-1)?.x ?? 0)} ${level}L${round(run[0]?.x ?? 0)} ${level}Z`,
                )
                .join("")}
              fill={ramp ? `url(#${id})` : undefined}
              className={cn(
                "forced-colors:fill-[Canvas]",
                !ramp && "fill-[color-mix(in_oklab,var(--chart-color)_22%,var(--card))]",
              )}
            />
            {ridge.median === undefined ? null : (
              <path
                data-slot={`${slot}-median`}
                d={mark(ridge.median, levelAt(ridge.curve ?? [], ridge.median))}
                strokeWidth={2}
                className={cn(thin, "stroke-foreground/75")}
              />
            )}
            <path
              data-slot={`${slot}-line`}
              data-series={ridge.key}
              d={
                ridge.ticks
                  ? ridge.ticks.map((x) => mark(x, 0.35)).join("")
                  : ridge.line === undefined
                    ? lineOf(runs, ridge, level)
                    : mark(ridge.line, 0.9)
              }
              strokeWidth={1.5}
              strokeLinejoin="round"
              className={cn(thin, ramp ? "stroke-foreground/60" : "stroke-(--chart-color)")}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The ridge one is on, in front of the others by a stronger line, and the place on it. */
function Active({ ridges }: { ridges: readonly Ridge[] }) {
  const frame = useChartFrame("RidgelineChart");
  const { mark } = useChartActive("RidgelineChart");
  const { slot, series } = frame;
  const s = mark?.series;
  const ridge = s === undefined ? undefined : ridges[s];
  if (!mark || s === undefined || !ridge) return null;
  const base = ridges.length - 1 - s;
  const level = round(frame.y(base));
  const top = frame.y(base + (ridge.heights[mark.row] ?? 0));
  const color = series[s]?.color ?? "";
  return (
    <>
      <svg
        data-slot={`${slot}-active`}
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full overflow-visible print:hidden"
        style={colorOf(color)}
      >
        <path
          data-slot={`${slot}-active-line`}
          d={lineOf(runsOf(frame, ridge, base), ridge, level)}
          strokeWidth={2.5}
          strokeLinejoin="round"
          className={cn(thin, "stroke-(--chart-color)")}
        />
        <path
          data-slot={`${slot}-active-place`}
          d={`M${round(mark.x)} ${level}V${round(top)}`}
          className={cn(thin, "stroke-foreground/50")}
        />
      </svg>
      <span
        data-slot={`${slot}-active-dot`}
        aria-hidden="true"
        className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) ring-2 ring-card [print-color-adjust:exact] forced-colors:bg-[CanvasText] print:hidden"
        style={{ ...colorOf(color), left: `${round(mark.x)}%`, top: `${round(top)}%` }}
      />
    </>
  );
}

/** The names of the rows, each standing on its base line, and what gives the plot its height. */
function Names({ ridges, height }: { ridges: readonly Ridge[]; height: number }) {
  const { slot, y } = useChartFrame("RidgelineChart");
  const { mark } = useChartActive("RidgelineChart");
  return (
    <>
      <div
        data-slot={`${slot}-height`}
        className="mt-2 mb-(--chart-foot) [grid-area:plot]"
        style={{ height: `${round(height)}rem` }}
      />
      <div
        data-slot={`${slot}-names`}
        // The slider and the table name every row.
        aria-hidden="true"
        className="pointer-events-none relative mt-2 mb-(--chart-foot) min-h-0 [grid-area:plot]"
      >
        {ridges.map(({ key, label }, i) => (
          <span
            key={key}
            data-slot={`${slot}-name`}
            data-series={key}
            className={cn(
              "absolute right-full mr-(--chart-gutter) w-(--chart-names-start) -translate-y-full truncate pr-3 text-right text-muted-foreground leading-4",
              mark?.series === i && "font-medium text-foreground",
            )}
            style={{ top: `${round(y(ridges.length - 1 - i))}%` }}
          >
            <bdi>{label}</bdi>
          </span>
        ))}
      </div>
    </>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function RidgelineChart(
  {
    data,
    index,
    valueKey,
    series: given,
    indexScale = "label",
    overlap: givenOverlap = 1.6,
    fill = "soft",
    scale = "shared",
    median = false,
    rowHeight = "md",
    bandwidth = "auto",
    min,
    max,
    color = "var(--chart-1, oklch(0.5 0.22 265))",
    valueLabel,
    percentileText = ordinal,
    groupText = describeGroup,
    ownNote = "Each curve has a height scale of its own.",
    format,
    axisFormat,
    locale: givenLocale,
    text,
    indexAxis,
    grid,
    tooltip = true,
    indexLabel,
    noValueLabel = "No data",
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const overlap = givenOverlap > 0 ? givenOverlap : 1.6;
  const measured = given === undefined;
  const limits = {
    ...(min === undefined ? {} : { min }),
    ...(max === undefined ? {} : { max }),
  };
  const groups = measured ? valueGroups(data, valueKey ?? "", index, limits) : [];
  const width = bandwidth === "auto" || !(bandwidth > 0) ? sharedBandwidth(groups) : bandwidth;
  const places = axisPlaces(groups, width, limits);
  const [from = 0, to = 1] = [places[0], places.at(-1)];

  const curves = groups.map((group) =>
    shapeOf(group) === "curve"
      ? smoothCurve(group, { ...limits, bandwidth: width, from, to, points: 160 })
      : [],
  );
  const lines = (given ?? []).map(({ key }) => data.map((row) => readValue(row, key)));
  const heightsOf = (own: readonly (number | null)[]) => own.flatMap((value) => value ?? []);
  const all = measured
    ? curves.map((curve) => curve.map(({ y }) => y))
    : lines.map((line) => heightsOf(line));
  // Curves stand on zero, and those with values below it on the lowest one.
  const least = all.flat().reduce((low, value) => Math.min(low, value), 0);
  const highest = highestOf(all.flat(), least) - least || 1;
  const rise = (s: number) => {
    const own = scale === "own" ? highestOf(all[s] ?? [], least) - least || 1 : highest;
    return (value: number) => ((value - least) / own) * overlap;
  };
  const ridges = measured
    ? groups.map((group, s): Ridge => {
        const { name, values } = group;
        const shape = shapeOf(group);
        const up = rise(s);
        const curve = (curves[s] ?? []).map(({ x, y }) => ({ x, y: up(y) }));
        return {
          key: name,
          label: name,
          color,
          curve,
          heights: places.map((at) => (values.length === 0 ? null : levelAt(curve, at))),
          ticks: shape === "ticks" ? values : undefined,
          line: shape === "line" ? values[0] : undefined,
          median: median && shape === "curve" ? (percentile(values, 50) ?? undefined) : undefined,
        };
      })
    : given.map(({ key, label, color: own }, s): Ridge => {
        const up = rise(s);
        return {
          key,
          label,
          color: own ?? color,
          heights: (lines[s] ?? []).map((value) => (value === null ? null : up(value))),
        };
      });
  const count = ridges.length;
  const top = count - 1 + Math.max(1, overlap);

  const write = measuredFormat(
    measured ? groups.flatMap(({ values }) => values) : lines.flatMap(heightsOf),
    locale,
    format,
  );
  const valueText = (value: number) => write.format(value);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  // What lies within one tick's width around a place: that says more than the height of the curve.
  const ticks = valueScale([], { min: from, max: to, ticks: 6 }).ticks;
  const reach = ((ticks[1] ?? to) - (ticks[0] ?? from)) / 2;
  const around = (row: number) => {
    const at = places[row] as number;
    return [Math.max(at - reach, min ?? -Infinity), Math.min(at + reach, max ?? Infinity)] as const;
  };

  const numeric = measured || indexScale === "number";
  /** Whether the points along the axis are named by a number alone. */
  const bare =
    !measured &&
    indexScale !== "time" &&
    data[0] !== undefined &&
    readValue(data[0], index) !== null;
  const ramp =
    fill === "ramp" && numeric && count > 0
      ? colorSteps(measured ? places : data.map((row) => readValue(row, index)))
      : undefined;
  const ramped = ramp && ramp.edges.length > 1 ? ramp : undefined;

  /** The marks that the reader walks, ridge by ridge, and the frame they were placed in. */
  const walked = useRef<{ marks: ChartFrameMark[]; frame: ChartFrameView | null }>({
    marks: [],
    frame: null,
  });
  const marksOf = (frame: ChartFrameView) => {
    const marks = ridges.flatMap(({ key, label, heights }, s) =>
      frame.visible.flatMap((row): ChartFrameMark[] => {
        const height = heights[row] ?? null;
        if (height === null) return [];
        const base = frame.y(count - 1 - s);
        const crest = frame.y(count - 1 - s + height);
        return [
          {
            id: `${key} ${frame.ids[row]}`,
            row,
            series: s,
            title: label,
            x: frame.x(row),
            y: (base + crest) / 2,
            height: base - crest,
          },
        ];
      }),
    );
    // Only the pointer and the keys read it, after this render
    walked.current = { marks, frame };
    return marks;
  };
  /** The mark of a ridge that is nearest to a place along the axis. */
  const nearest = (s: number, x: number) => {
    let found: number | null = null;
    let distance = Infinity;
    walked.current.marks.forEach((mark, i) => {
      const own = Math.abs(mark.x - x);
      if (mark.series === s && own < distance) [found, distance] = [i, own];
    });
    return found;
  };
  // Where curves overlap, a pointer means the row whose base line is next below it.
  const locate = ({ x, y, width: across, height }: ChartPointer) => {
    const { frame } = walked.current;
    const at = ridges.findIndex(
      (_, s) => (frame?.y(count - 1 - s) ?? 0) >= (y / height) * 100 - 1e-6,
    );
    return nearest(at < 0 ? count - 1 : at, (x / across) * 100);
  };
  const step = (at: number, key: ChartCursorKey): number | null => {
    const { marks } = walked.current;
    const here = marks[at];
    if (!here) return null;
    const first = marks.findIndex(({ series }) => series === here.series);
    // The marks of a ridge follow each other.
    const last = first + marks.filter(({ series }) => series === here.series).length - 1;
    const within = (next: number) => Math.min(last, Math.max(first, next));
    const aside = (by: number) => {
      // A row without any value is passed over.
      for (let s = (here.series ?? 0) + by; s >= 0 && s < count; s += by) {
        const found = nearest(s, here.x);
        if (found !== null) return found;
      }
      return at;
    };
    const jump = Math.max(1, Math.round((last - first) / 10));
    const ways: Partial<Record<ChartCursorKey, () => number>> = {
      ArrowLeft: () => within(at - 1),
      ArrowRight: () => within(at + 1),
      ArrowUp: () => aside(-1),
      ArrowDown: () => aside(1),
      PageDown: () => within(at - jump),
      PageUp: () => within(at + jump),
      Home: () => first,
      End: () => last,
      "Control+Home": () => 0,
      "Control+End": () => marks.length - 1,
    };
    return ways[key]?.() ?? null;
  };
  const firstHeights = (ridges[0]?.heights ?? []).filter((height) => height !== null);

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="ridgeline-chart"
      // Its rows give it its height, unless the caller does.
      className={cn(
        "h-auto *:data-[slot=ridgeline-chart-stage]:basis-auto!",
        // A place such as "-6 to -4" keeps its order in a page that runs from right to left.
        "**:data-[slot=chart-tooltip-label]:[unicode-bidi:plaintext]",
        className,
      )}
      data={measured ? places.map((at) => ({ at })) : data}
      index={(measured ? "at" : index) as never}
      indexScale={measured ? "number" : indexScale}
      indexFormat={measured ? (axisFormat ?? format) : undefined}
      series={ridges.map(({ key, label, color: own }) => ({ key, label, color: own })) as never}
      values={measured ? ridges.map(({ heights }) => heights) : lines}
      spans={(shown) =>
        shown.map((s) =>
          (ridges[s]?.heights ?? []).map((height) =>
            height === null ? null : { from: count - 1 - s, to: count - 1 - s + height },
          ),
        )
      }
      min={0}
      max={top}
      format={measured ? undefined : format}
      axisFormat={axisFormat}
      locale={givenLocale}
      text={text}
      noValueLabel={noValueLabel}
      indexLabel={indexLabel ?? index}
      legend={false}
      // Every row has a full line: a sample with dashes would show what isn't there.
      swatch="dot"
      valueAxis={{ hidden: true }}
      grid={{ lines: "none", ...grid }}
      gutters={{ start: ridges.map(({ label }) => label) }}
      indexAxis={{ ...(valueLabel ? { title: valueLabel } : {}), ...indexAxis }}
      tooltip={tooltip && { placement: "mark", ...(tooltip === true ? {} : tooltip) }}
      rowText={
        measured
          ? (row) => {
              const [start, end] = around(row).map(valueText);
              return fillTemplate(text?.between ?? "{from} to {to}", {
                from: start as string,
                to: end as string,
              });
            }
          : undefined
      }
      marks={marksOf}
      cursor={{ locate, step, start: firstHeights.indexOf(highestOf(firstHeights, 0)) }}
      details={(row, shown) =>
        shown.map((s) => {
          const [start, end] = measured ? around(row) : [0, 0];
          const group = groups[s];
          const value = group ? shareWithin(group, end, start) : (lines[s]?.[row] ?? null);
          return {
            key: ridges[s]?.key ?? "",
            // "Week 7: 12" and not "7: 12".
            label: `${bare ? `${indexLabel ?? index} ` : ""}${walked.current.frame?.rows[row] ?? ""}`,
            value,
            text: value === null ? noValueLabel : (group ? percent : write).format(value),
            series: s,
          };
        })
      }
      summaryText={
        measured
          ? tellGroups(
              groups.map((group) => groupFacts(group.name, group, valueText, locale)),
              groupText,
              text?.more,
            )
          : undefined
      }
      summaryNote={scale === "own" ? ownNote : undefined}
      table={measured ? tableOf(groups) : undefined}
    >
      <ChartPlot>
        <Ridges ridges={ridges} ramp={ramped} />
        <Active ridges={ridges} />
      </ChartPlot>
      <Names ridges={ridges} height={top * rowHeights[rowHeight]} />
      {ramped ? (
        <ChartScaleLegend
          slot="ridgeline-chart-legend"
          scale={ramped}
          format={measured ? valueText : new Intl.NumberFormat(locale, axisFormat).format}
          className="mt-3"
        />
      ) : null}
      {children}
    </ChartFrame>
  );

  function tableOf(list: readonly ValueGroup[]) {
    return {
      head: [indexLabel ?? index, text?.values ?? "Values", ...percents.map(percentileText)],
      rows: list.map(({ name, values }) => ({
        header: name,
        cells: [
          new Intl.NumberFormat(locale).format(values.length),
          ...percents.map((at) => {
            const value = percentile(values, at);
            return value === null ? noValueLabel : valueText(value);
          }),
        ],
      })),
    };
  }
});

/** Many curves on one axis, one row for each, that may rise over the row above. */
export const RidgelineChart = Chart as unknown as <T extends object>(
  props: RidgelineChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
