"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactNode, useContext } from "react";
import {
  type ChartAxisSide,
  ChartContext,
  ChartGroupContext,
  ChartPanelContext,
  type ChartSeriesView,
  shownSeries,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind, ValueScaleKind } from "../../lib/chart-scales.js";
import type { ChartCurve } from "../../lib/chart-shapes.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import {
  type ChartSeries,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import {
  clipOf,
  extremesOf,
  forecastRows,
  gapClip,
  type LineChartZone,
  rebaseLines,
  rowPlaces,
  summarizeLines,
  zoneAt,
  zoneBands,
} from "../../lib/line-chart-math.js";
import type { ChartAnnotation } from "./chart-annotations.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartAreas, ChartEndLabels, ChartLines, ChartPath } from "./chart-lines.js";
import { ChartPoints } from "./chart-points.js";

// Line Chart on a Chart Frame. A Line Chart that asks for none of this draws itself without the frame, as it always has.

export interface LineChartSeries<K extends string = string> extends ChartSeries<K> {
  /** Fills the area under the line, fading to its base. Not on an axis without zero. Default false. */
  area?: boolean | undefined;
  /** A dot on every value or on the last one. Default the chart's. */
  points?: "none" | "all" | "last" | undefined;
  /** The row from which on the values are expected ones, by its text or its time: the line is dotted and lighter there. */
  forecastFrom?: string | number | undefined;
  /**
   * A text field with this series' own name for the row, such as "Mon 2 Dec" for last week's Monday. The tooltip, the
   * slider and the table add it to the value.
   */
  rowLabelKey?: string | undefined;
  /** A thin grey line behind the one that matters, left out of the tooltip. Default false. */
  muted?: boolean | undefined;
  /** The value axis it is read on: "end" is a second one at the right. Default "start". */
  axis?: ChartAxisSide | undefined;
  /** For a series with a unit of its own. Default the chart's. */
  format?: Intl.NumberFormatOptions | undefined;
}

export type { LineChartZone };

export interface LineChartOwnProps<
  T extends object = object,
  S extends IndexScaleKind = IndexScaleKind,
> extends ChartBaseProps<T> {
  /** One row for each point, in the order they are drawn. An axis of times or numbers puts them in its own order. */
  data: readonly T[];
  /** The field that names each row: shown as written, or with `indexScale="time"` a time. */
  index: S extends "time" ? TimeKey<T> : LabelKey<T>;
  /** The number fields to draw, one line each, up to five that aren't muted. */
  series: readonly LineChartSeries<NumericKey<T>>[];
  /** A curve that never overshoots, straight lines, or steps at, before or halfway between the values. Default "smooth". */
  curve?: Exclude<ChartCurve, "level"> | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: S | undefined;
  /** An axis of powers of ten, for values over several of them. "symlog" has a place for zero and below. Default "linear". */
  valueScale?: Exclude<ValueScaleKind, "time"> | undefined;
  /** Whether the value axis has zero, or fits the data, which leaves the areas out. Default "zero". */
  baseline?: "zero" | "data" | undefined;
  /** The ends of the value axis. */
  min?: number | undefined;
  max?: number | undefined;
  /** Whether a missing value breaks its line, or a thin dashed piece leads over it. Default "break". */
  gaps?: "break" | "join" | undefined;
  /** A dot on every value or on the last one. Default "none", and "last" with the names at the ends. */
  points?: "none" | "all" | "last" | undefined;
  /**
   * The names at the ends of the lines, in place of the legend, which a chart under 28rem has instead; or the highest and
   * the lowest value at their points. Default "none".
   */
  labels?: "none" | "ends" | "extremes" | undefined;
  /**
   * Each line as its change since its first value in sight, in percent, or with that value as 100. The true values stand
   * beside it in tooltip and table. Default "none".
   */
  rebase?: "none" | "percent" | "index" | undefined;
  /** Stretches of the value axis with a meaning, for a chart with one series: the line takes their tone in them. */
  zones?: readonly LineChartZone[] | undefined;
  /** Stands after an expected value. Default "forecast". */
  forecastLabel?: string | undefined;
  /**
   * Below the plot, for a line that can't be rebased. Default "{series} starts at {value}, so its change can't be shown."
   */
  noBaseLabel?: string | undefined;
}

export type LineChartProps<
  T extends object = object,
  S extends IndexScaleKind = IndexScaleKind,
> = LineChartOwnProps<T, S> & Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
export type ErasedLineChartProps = Omit<LineChartOwnProps, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly LineChartSeries[];
    idKey?: string | undefined;
  };

/** The same as the lines of Chart Annotations at the limits. */
const toneColors: Record<LineChartZone["tone"], string> = {
  success: "var(--success, oklch(0.55 0.13 150))",
  warning: "var(--warning, oklch(0.75 0.15 75))",
  error: "var(--destructive, oklch(0.58 0.2 27))",
};

/**
 * A part of the plot, cut to `clip`, in which the lines look otherwise. The line in it is the whole one, so that the parts
 * meet at any point of a curve, and glide together.
 */
function Piece({
  clip,
  change,
  forecast = false,
  tone,
  children,
}: {
  clip: string;
  change: Partial<ChartSeriesView>;
  forecast?: boolean | undefined;
  tone?: string | undefined;
  children: ReactNode;
}) {
  const frame = useChartFrame("LineChart");
  return (
    <div
      data-slot={`${frame.slot}-piece`}
      data-forecast={forecast ? "" : undefined}
      data-tone={tone}
      className={cn("pointer-events-none absolute inset-0", forecast && "opacity-70")}
      style={{ clipPath: clip }}
    >
      <ChartContext.Provider
        value={{ ...frame, series: frame.series.map((item) => ({ ...item, ...change })) }}
      >
        {children}
      </ChartContext.Provider>
    </div>
  );
}

const dotted = { dash: "1 5", cap: "round" } as const;
const thin = { dash: "3 3", cap: "butt" } as const;

function Lines({
  curve,
  gaps,
  points,
  given,
  zones,
  isForecast,
}: Required<Pick<ErasedLineChartProps, "gaps" | "points">> & {
  curve: ChartCurve;
  given: readonly LineChartSeries[];
  zones: readonly LineChartZone[];
  isForecast: (series: number, row: number) => boolean;
}) {
  const frame = useChartFrame("LineChart");
  const shown = shownSeries(frame, undefined, "LineChart");
  const grey = shown.filter(({ muted }) => muted);
  const lines = shown.filter(({ muted }) => !muted);
  const bands = zoneBands(zones, frame.y);

  /** Where the expected part of a line begins: at the last value before it. Null without one. */
  const splitOf = (s: number) => {
    let last = Number.NEGATIVE_INFINITY;
    for (const row of frame.order) {
      if ((frame.values[s]?.[row] ?? null) === null) continue;
      if (isForecast(s, row)) return last;
      last = frame.x(row);
    }
    return null;
  };
  const areas = lines.filter(({ index, axis }) => {
    const [low, high] = (axis === "end" ? frame.valueScales.end : frame.valueScales.start)
      ?.domain ?? [0, 0];
    // From a cut axis an area would lie about how large the values are.
    return given[index]?.area === true && low <= 0 && high >= 0;
  });

  return (
    <>
      {areas.length > 0 ? <ChartAreas keys={areas.map(({ key }) => key)} curve={curve} /> : null}
      {grey.length > 0 ? <ChartLines keys={grey.map(({ key }) => key)} curve={curve} /> : null}
      {lines.map(({ key, index }) => {
        const over =
          gaps === "join" ? gapClip(frame.order, frame.values[index] ?? [], frame.x) : "";
        const split = splitOf(index);
        const halves = split === null ? [null] : Number.isFinite(split) ? [false, true] : [true];
        const line = (
          <ChartLines
            key={key}
            keys={[key]}
            curve={curve}
            points={given[index]?.points ?? points}
          />
        );
        return [
          over ? (
            <Piece key={`${key} gaps`} clip={over} change={thin}>
              <ChartLines keys={[key]} curve={curve} gaps="join" strokeWidth={1} />
            </Piece>
          ) : null,
          split === null && bands.length === 1
            ? line
            : bands.flatMap((band, i) =>
                halves.map((forecast) => (
                  <Piece
                    // biome-ignore lint/suspicious/noArrayIndexKey: a band is its place on the axis
                    key={`${key} ${i} ${forecast}`}
                    clip={clipOf(band, split ?? 0, forecast)}
                    change={{
                      ...(forecast ? dotted : {}),
                      ...(band.tone ? { color: toneColors[band.tone] } : {}),
                    }}
                    forecast={forecast === true}
                    tone={band.tone ?? undefined}
                  >
                    {line}
                  </Piece>
                )),
              ),
        ];
      })}
    </>
  );
}

/** The highest and the lowest value of each line, written at their points. */
function Extremes() {
  const frame = useChartFrame("LineChart");
  const found = shownSeries(frame, undefined, "LineChart")
    .filter(({ muted }) => !muted)
    .flatMap(({ key, index, axis }) =>
      extremesOf(frame.visible, frame.values[index] ?? []).map(({ row, value, highest }) => ({
        id: `${key} ${highest}`,
        x: frame.x(row),
        y: frame.y(value, axis),
        series: index,
        value,
        highest,
      })),
    );
  return (
    <>
      <ChartPoints points={found} size="sm" />
      {found.map(({ id, x, y, series, value, highest }) => {
        // Above the highest and below the lowest, or beside them where the plot ends there.
        const above = highest !== frame.y(1) > frame.y(0);
        const beside = above ? y < 12 : y > 88;
        // At the plot's sides the text begins or ends at its point, off the numbers of the axis.
        const shift = beside
          ? x > 75
            ? "calc(-100% - 8px)"
            : "8px"
          : x < 6
            ? "-3px"
            : x > 94
              ? "calc(-100% + 3px)"
              : "-50%";
        return (
          <span
            key={id}
            data-slot="line-chart-dot-label"
            dir="auto"
            aria-hidden="true"
            className="pointer-events-none absolute whitespace-nowrap text-foreground tabular-nums [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]"
            style={{
              left: `${round(x)}%`,
              top: `${round(y)}%`,
              translate: `${shift} ${beside ? "-50%" : above ? "calc(-100% - 5px)" : "5px"}`,
            }}
            suppressHydrationWarning
          >
            {frame.formatValue(value, series)}
          </span>
        );
      })}
    </>
  );
}

/** Each limit as a line with its name, and a zone with two of them as a band: the meaning doesn't hang on colour. */
const limitsOf = (zones: readonly LineChartZone[]): ChartAnnotation[] =>
  zones.flatMap(({ from, to, tone, label }): ChartAnnotation[] => {
    const at = from ?? to;
    if (at === undefined) return [];
    return from !== undefined && to !== undefined
      ? [{ type: "band", axis: "value", from, to, tone, label }]
      : [{ type: "line", axis: "value", at, tone, label }];
  });

/** Thirty of them on each other are still no more than a background. */
const mutedColor = "color-mix(in oklab, var(--muted-foreground) 50%, transparent)";

/** What an index begins at. */
function Hundred() {
  const { y } = useChartFrame("LineChart");
  return <ChartPath d={`M0 ${round(y(100))}L100 ${round(y(100))}`} strokeWidth={1} />;
}

/** Below 28rem the names have no room beside the plot, and the legend takes their place. */
const swapped =
  "@md:[&_[data-slot=chart-legend]]:[display:none] @max-md:[&_[data-slot=line-chart-end-labels]]:[display:none] @max-md:[&_[data-slot=line-chart-stage-grid]]:[--chart-names-end:0px]!";

export const FramedLineChart = forwardRef<HTMLElement, ErasedLineChartProps>(function LineChart(
  {
    data,
    index,
    series: given,
    curve = "smooth",
    indexScale = "label",
    valueScale = "linear",
    rebase = "none",
    baseline = rebase === "index" ? "data" : "zero",
    gaps = "break",
    labels = "none",
    points = labels === "ends" ? "last" : "none",
    zones: givenZones,
    forecastLabel = "forecast",
    noBaseLabel = "{series} starts at {value}, so its change can't be shown.",
    legend,
    format,
    locale: givenLocale,
    timeZone = "UTC",
    group = true,
    annotations = [],
    range: givenRange,
    defaultRange,
    onRangeChange,
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const panel = useContext(ChartPanelContext);
  const outer = useContext(ChartGroupContext);
  const own = given.map(({ key }) => data.map((row) => readValue(row, key)));
  const places = rowPlaces(
    data.map((row) => (row as Record<string, unknown>)[index]),
    indexScale,
    timeZone,
  );
  const forecasts = given.map(({ forecastFrom }) =>
    forecastFrom === undefined
      ? null
      : forecastRows(
          places,
          indexScale === "label"
            ? (places.find((_, row) => labelOf(data[row] ?? {}, index) === String(forecastFrom)) ??
                null)
            : (rowPlaces([forecastFrom], indexScale, timeZone)[0] ?? null),
        ),
  );
  // A name that the data doesn't have begins no forecast.
  const isForecast = (s: number, row: number) => forecasts[s]?.has(row) === true;

  // Rebased lines begin anew with what is in sight, so the chart has to know what that is.
  const [range, setRange] = useOwnState(
    givenRange === undefined ? (panel?.range ?? (group ? outer?.range : undefined)) : givenRange,
    defaultRange ?? null,
    onRangeChange,
  );
  const based = rebase === "none" ? null : rebaseLines(own, places, range, rebase);
  const formats = given.map((item, s) => exactFormat(own[s] ?? [], locale, item.format ?? format));
  const write = (s: number, value: number) => formats[s]?.format(value) ?? "";
  const without =
    based?.bases.flatMap((base, s) =>
      base !== null && based.lines[s]?.every((value) => value === null)
        ? [fillTemplate(noBaseLabel, { series: given[s]?.label ?? "", value: write(s, base) })]
        : [],
    ) ?? [];

  const zones = given.length === 1 ? (givenZones ?? []) : [];
  const values = based?.lines ?? own;
  const noteAt = (s: number, row: number) => {
    const value = values[s]?.[row] ?? null;
    const name = given[s]?.rowLabelKey;
    const notes = [
      based ? write(s, own[s]?.[row] ?? 0) : "",
      isForecast(s, row) ? forecastLabel : "",
      value === null ? "" : (zoneAt(zones, value)?.label ?? ""),
      name === undefined ? "" : labelOf(data[row] ?? {}, name),
    ];
    return notes.filter(Boolean).join(", ") || undefined;
  };

  const written: Intl.NumberFormatOptions | undefined = based
    ? {
        maximumFractionDigits: 1,
        ...(rebase === "percent" ? { style: "percent", signDisplay: "exceptZero" } : {}),
      }
    : format;
  const named = given.filter(({ muted }) => !muted);
  /** The frame's own summary would be about the highest of all lines, and those may all be muted. */
  const summarize = (shown: readonly number[]) => {
    const lines = shown.filter((s) => !given[s]?.muted);
    const changes = based ? exactFormat(values.flat(), locale, written) : null;
    return summarizeLines(
      lines.map((s) => ({ label: given[s]?.label ?? "", values: values[s] ?? [] })),
      data.map((row) => labelOf(row, index)),
      places,
      indexScale,
      timeZone,
      locale,
      {
        formatValue: (value, i) => changes?.format(value) ?? write(lines[i] ?? 0, value),
        text: props.text,
        reverse: props.valueAxis?.reverse,
      },
    );
  };
  const atEnds = labels === "ends";
  const swaps = atEnds && legend === undefined && named.length > 1;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="line-chart"
      className={cn(swaps && swapped, className)}
      data={data}
      index={index as never}
      series={given.map(({ key, label, color, muted, axis, format: own }) => ({
        key: key as never,
        label,
        // The legend shows what the line is.
        color: muted ? mutedColor : color,
        muted,
        axis,
        format: based ? undefined : own,
      }))}
      idKey={props.idKey as never}
      values={values}
      noteAt={noteAt}
      indexScale={indexScale}
      // A change can be below zero, where powers have no place.
      valueScale={rebase === "percent" ? "linear" : valueScale}
      baseline={baseline}
      reach={rebase === "index" ? [100] : undefined}
      format={written}
      summaryText={named.length < given.length ? summarize : undefined}
      locale={givenLocale}
      timeZone={timeZone}
      group={group}
      annotations={[...limitsOf(zones), ...annotations]}
      legend={legend ?? named.length > 1}
      gutters={atEnds ? { end: named.map(({ label }) => label) } : undefined}
      {...(based
        ? { range, onRangeChange: setRange }
        : { range: givenRange, defaultRange, onRangeChange })}
    >
      <ChartPlot>
        {rebase === "index" ? <Hundred /> : null}
        <Lines
          curve={curve}
          gaps={gaps}
          points={points}
          given={given}
          zones={zones}
          isForecast={isForecast}
        />
        {labels === "extremes" ? <Extremes /> : null}
      </ChartPlot>
      {atEnds ? <ChartEndLabels keys={named.map(({ key }) => key)} /> : null}
      {without.map((text) => (
        <p
          key={text}
          data-slot="line-chart-note"
          className="wrap-anywhere mt-2 text-muted-foreground"
        >
          {text}
        </p>
      ))}
      {children}
    </ChartFrame>
  );
});
