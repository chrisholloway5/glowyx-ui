"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes } from "react";
import { shownSeries, useChartFrame } from "../../hooks/chart-context.js";
import type { PartProps } from "../../hooks/use-part.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { seriesStyle, toneStyle } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import { type ChartCurve, type StackSpan, stackValues } from "../../lib/chart-shapes.js";
import {
  type ChartSeries,
  type LabelKey,
  type NumericKey,
  readValue,
  round,
  shares,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartAreas, ChartLines } from "./chart-lines.js";

/** One layer: the number field it reads, its name, and an optional colour. */
export type AreaChartSeries<K extends string = string> = ChartSeries<K>;

/**
 * A row without any value is a gap. Where only some layers lack one, the others go on, and those that lack it have no
 * thickness there: the row's sum is one of what is known.
 */
export interface AreaChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each point in time. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The layers. The first lies at the bottom. */
  series: readonly AreaChartSeries<NumericKey<T>>[];
  /**
   * On one another; as shares of 100%; or each from zero, one in front of the other. Values below zero can't be stacked:
   * with any, the chart draws "overlaid" and says so in its summary. Default "stacked".
   */
  layout?: "stacked" | "percent" | "overlaid" | undefined;
  /**
   * Default "linear" for a stack, where a bend in one layer would bend all those above it, and "smooth" for areas that lie
   * in front of each other, as in a Line Chart.
   */
  curve?: Extract<ChartCurve, "smooth" | "linear" | "step"> | undefined;
  /** A tint, the full colour or the patterns. Overlaid areas are always soft. Default "soft". */
  fill?: "soft" | "solid" | "pattern" | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** The layers from the bottom up: as given, or the one with the largest sum first. Default "given". */
  order?: "given" | "largest-first" | undefined;
  /** In a stack, adds the sum of a row to tooltip, slider and table. Default true. */
  total?: boolean | undefined;
  /**
   * Writes the names into the layers where they fit. The legend stays for those that are too thin; with `legend={false}`
   * it goes. Default "none".
   */
  labels?: "none" | "inside" | undefined;
  /** Of more series, the smallest become one grey layer on top. Default 8. */
  maxSeries?: number | undefined;
  /** The name of that layer. Default "Other". */
  otherLabel?: string | undefined;
  /** The sentence of the summary when values below zero undo the stack. */
  overlaidNote?: string | undefined;
}

export type AreaChartProps<T extends object = object> = AreaChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<AreaChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: never;
    series: readonly AreaChartSeries[];
    idKey?: never | undefined;
  };

const sumOf = (values: readonly (number | null)[]) =>
  values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

/** The names in the layers, each where its layer is thickest over three rows. One that doesn't fit isn't there. */
function LayerNames({ card }: { card: boolean }) {
  const frame = useChartFrame("AreaChart");
  const { slot, visible } = frame;
  return (
    <div
      data-slot={`${slot}-names`}
      aria-hidden="true"
      className="absolute inset-0 [container-type:size]"
    >
      {shownSeries(frame, undefined, "AreaChart").map((item) => {
        const places = visible.map((row) => {
          const span = frame.spanAt(item.index, row);
          return span ? { top: frame.y(span.to), bottom: frame.y(span.from) } : null;
        });
        const heightAt = (i: number) => {
          const at = places[i];
          return at ? at.bottom - at.top : 0;
        };
        let best = 0;
        let most = -1;
        for (let i = 0; i < places.length; i++) {
          // At the ends a name has room to one side only.
          const inner = i > 0 && i < places.length - 1;
          const least = inner
            ? Math.min(heightAt(i - 1), heightAt(i), heightAt(i + 1))
            : heightAt(i) / 2;
          if (least > most) [best, most] = [i, least];
        }
        const at = places[best];
        if (!at || most <= 0) return null;
        const x = frame.x(visible[best] as number);
        return (
          <span
            key={item.key}
            data-slot={`${slot}-name`}
            dir="auto"
            className={cn(
              "pointer-events-none absolute flex items-center overflow-hidden whitespace-nowrap rounded-xs px-1 font-medium text-foreground leading-5",
              card && "bg-card [print-color-adjust:exact]",
            )}
            style={{
              left: `${round(x)}%`,
              top: `${round((at.top + at.bottom) / 2)}%`,
              translate: `${centredInside(x)} -50%`,
              maxHeight: `clamp(0px, (${round(most)}cqb - 1.375rem) * 9999, 1.25rem)`,
            }}
          >
            {item.label}
          </span>
        );
      })}
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function AreaChart(
  {
    data,
    series: given,
    layout = "stacked",
    curve: givenCurve,
    fill = "soft",
    order = "given",
    total = true,
    labels = "none",
    maxSeries = 8,
    otherLabel = "Other",
    overlaidNote = "The areas lie in front of each other from zero, because values below zero can't be stacked.",
    tooltip = true,
    axisFormat,
    annotations,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  // A layer keeps the colour of its place in `series`, wherever it lies.
  let layers = given.map((item, i) => {
    const values = data.map((row) => readValue(row, item.key));
    return { ...item, color: seriesStyle(i, item.color).color, values, sum: sumOf(values) };
  });
  const most = Math.max(2, maxSeries);
  if (layers.length > most) {
    const bySum = [...layers].sort((a, b) => b.sum - a.sum);
    const kept = new Set(bySum.slice(0, most - 1));
    const rest = layers.filter((layer) => !kept.has(layer));
    const values = data.map((_, row) => {
      const own = rest.flatMap((layer) => layer.values[row] ?? []);
      return own.length > 0 ? sumOf(own) : null;
    });
    layers = layers.filter((layer) => kept.has(layer));
    layers.push({
      key: "other of the series",
      label: otherLabel,
      color: toneStyle("neutral").color,
      values,
      // On top, however large it is.
      sum: Number.NEGATIVE_INFINITY,
    });
  }

  const values = layers.map((layer) => layer.values);
  const negative = values.some((line) => line.some((value) => value !== null && value < 0));
  const drawn = negative ? "overlaid" : layout;
  const inParts = drawn === "percent";
  const stacked = drawn !== "overlaid";
  const curve = givenCurve ?? (stacked ? "linear" : "smooth");
  // Only how they lie: a layer that changed its place in the list would change its pattern, too.
  const sumAt = (s: number) => layers[s]?.sum ?? 0;
  const upwards = layers.map((_, s) => s);
  if (order === "largest-first") upwards.sort((a, b) => sumAt(b) - sumAt(a));

  const spans = (shown: readonly number[]): (StackSpan | null)[][] => {
    const lying = upwards.filter((s) => shown.includes(s));
    const stack = stackValues(
      lying.map((s) => values[s] ?? []),
      { offset: inParts ? "percent" : "none" },
    );
    const part = inParts ? 100 : 1;
    // A row without any value is one that nobody knows, and none that fell to zero.
    const known = data.map((_, row) => shown.some((s) => (values[s]?.[row] ?? null) !== null));
    return shown.map((s) =>
      (stack[lying.indexOf(s)] ?? []).map(({ from, to }, row) =>
        known[row] ? { from: from / part, to: to / part } : null,
      ),
    );
  };
  const shareAt = (s: number, row: number, shown: readonly number[]) => {
    const parts = shares(shown.map((other) => values[other]?.[row] ?? 0));
    return `${parts[shown.indexOf(s)] ?? 0}%`;
  };
  // The largest behind the others, or it would hide them.
  const byPeak = [...layers]
    .sort(
      (a, b) => Math.max(...b.values.map((v) => v ?? 0)) - Math.max(...a.values.map((v) => v ?? 0)),
    )
    .map(({ key }) => key);
  const named = labels === "inside" && stacked;

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="area-chart"
      data={data}
      series={layers.map(({ key, label, color }) => ({ key: key as never, label, color }))}
      values={values}
      spans={stacked ? spans : undefined}
      noteAt={inParts ? shareAt : undefined}
      stacked={stacked}
      levelFormat={inParts ? { style: "percent" } : undefined}
      total={total && drawn === "stacked"}
      max={inParts ? 1 : undefined}
      axisFormat={axisFormat ?? (inParts ? { style: "percent" } : undefined)}
      swatch={!stacked ? "line" : fill === "soft" ? "area" : fill === "solid" ? "cell" : "bar"}
      // An average of sums has no place among shares.
      annotations={
        inParts
          ? annotations?.filter(({ type }) => !["average", "median", "trend"].includes(type))
          : annotations
      }
      tooltip={
        tooltip && stacked ? { sort: "stack", ...(tooltip === true ? {} : tooltip) } : tooltip
      }
      summaryNote={negative && layout !== "overlaid" ? overlaidNote : undefined}
    >
      <ChartPlot>
        {stacked ? (
          <ChartAreas
            base="stack"
            keys={upwards.map((s) => layers[s]?.key ?? "")}
            curve={curve}
            fill={fill}
          />
        ) : (
          <>
            <ChartAreas keys={byPeak} curve={curve} />
            <ChartLines keys={byPeak} curve={curve} />
          </>
        )}
        {named ? <LayerNames card={fill !== "soft"} /> : null}
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Parts of a whole over time: stacked, as shares, or one in front of the other. */
export const AreaChart = Chart as unknown as <T extends object>(
  props: AreaChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
