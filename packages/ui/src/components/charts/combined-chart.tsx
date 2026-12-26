"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useContext,
} from "react";
import {
  ChartContext,
  type ChartFrameView,
  ChartGroupContext,
  ChartPanelContext,
  type ChartSwatchKind,
  drawnRows,
  shownSeries,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type ChartCurve, type StackSpan, stackValues } from "../../lib/chart-shapes.js";
import {
  type ChartSeries,
  type LabelKey,
  type NumericKey,
  readValue,
} from "../../lib/chart-utils.js";
import { ChartBars, type ChartBarsProps } from "./chart-bars.js";
import {
  type ChartBaseProps,
  ChartFrame,
  type ChartFrameOwnProps,
  ChartPlot,
} from "./chart-frame.js";
import { ChartAreas, ChartLines, type ChartLinesProps } from "./chart-lines.js";
import { ChartPoints } from "./chart-points.js";

/** One series: the number field it reads, its name, and how it is drawn. */
export interface CombinedChartSeries<K extends string = string> extends ChartSeries<K> {
  type: "bar" | "line" | "area" | "points";
  /** Which axis it is read on. Default "start". */
  axis?: "start" | "end" | undefined;
  /** For bars: those with the same name lie on one another. */
  stack?: string | undefined;
  /** How its values are written, for a unit of its own. Default the chart's. */
  format?: Intl.NumberFormatOptions | undefined;
}

export interface CombinedChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each place on the index axis, in the order they are drawn. */
  data: readonly T[];
  /** The field that names the rows. With `indexScale="time"` it holds dates, as text or in milliseconds. */
  index: LabelKey<T>;
  /** What to draw. Areas lie behind bars, bars behind lines and lines behind points, whatever the order here. */
  series: readonly CombinedChartSeries<NumericKey<T>>[];
  /**
   * The axis of the series with `axis: "end"`. Both axes have their zero on one line and as many gridlines, unless `align`
   * is "free" or one of them has a `min` or a `max`. Above each stand the samples of its series, and its
   * `title`.
   */
  endAxis?: ChartFrameOwnProps["secondAxis"] | undefined;
  /** The shape of lines and areas. Default "linear". */
  curve?: ChartCurve | undefined;
  /** A dot on every value of a line, or on the last. Default "none". */
  dots?: ChartLinesProps["points"] | undefined;
  /** The pattern of each series on its bars, or its full colour. Default "pattern". */
  fill?: "pattern" | "solid" | undefined;
  /** At most 3rem wide, 0.5rem, or the whole band. Default "auto". */
  barSize?: ChartBarsProps["barSize"] | undefined;
  /** Rows one after the other, or at their date. Default "label". */
  indexScale?: "label" | "time" | undefined;
  /** The ends of the value axis. */
  min?: number | undefined;
  max?: number | undefined;
}

export type CombinedChartProps<T extends object = object> = CombinedChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<CombinedChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly CombinedChartSeries[];
    idKey?: never | undefined;
  };

const slot = "combined-chart";
const swatches: Readonly<Record<CombinedChartSeries["type"], ChartSwatchKind>> = {
  bar: "bar",
  line: "line",
  area: "area",
  points: "point",
};
/** The share of a row's band that its bars stand in, when there are several. */
const GROUP = 0.84;

/** The keys of the series of one kind. */
const keysOf = (series: readonly CombinedChartSeries[], type: CombinedChartSeries["type"]) =>
  series.flatMap((item) => (item.type === type ? [item.key] : []));

/** The bars of a row beside each other, where some of them are stacks. */
function Stacks({
  stacks,
  ...props
}: { stacks: readonly (readonly string[])[] } & Pick<ChartBarsProps, "fill" | "barSize">) {
  const frame = useChartFrame("CombinedChart");
  const shown = stacks
    .map((keys) => shownSeries(frame, keys, "CombinedChart").map(({ key }) => key))
    .filter((keys) => keys.length > 0);
  return shown.map((keys, i) => {
    const extent: ChartFrameView["extent"] = (row) => {
      const { from, to } = frame.extent(row);
      const width = ((to - from) * GROUP) / shown.length;
      const start = (from + to) / 2 + (i - shown.length / 2) * width;
      return { from: start, to: start + width };
    };
    return (
      <ChartContext.Provider
        key={keys[0]}
        value={shown.length === 1 ? frame : { ...frame, extent }}
      >
        <ChartBars {...props} layout="stacked" keys={keys} />
      </ChartContext.Provider>
    );
  });
}

/** An edge in the colour of the card around the lines, which keeps them apart from the bars they cross. */
function Edges(props: ChartLinesProps) {
  const frame = useChartFrame("CombinedChart");
  const series = frame.series.map((item) => ({ ...item, color: "var(--card, Canvas)", dash: "" }));
  return (
    <div data-slot={`${slot}-edges`} className="contents forced-colors:[&_path]:stroke-[Canvas]!">
      <ChartContext.Provider value={{ ...frame, slot: `${slot}-edge`, series }}>
        <ChartLines {...props} points="none" strokeWidth={5} />
      </ChartContext.Provider>
    </div>
  );
}

/** The series of points, each value by itself. */
function Marks({ keys }: { keys: readonly string[] }) {
  const frame = useChartFrame("CombinedChart");
  const series = shownSeries(frame, keys, "CombinedChart");
  const rows = drawnRows(frame);
  const { values } = useChartMotion(
    series.map(({ index, axis }) =>
      rows.map((row) => {
        const value = frame.values[index]?.[row] ?? null;
        return value === null ? null : frame.y(value, axis);
      }),
    ),
    {
      ref: frame.plotRef,
      series: series.map(({ key }) => key),
      keys: rows.map((row) => frame.ids[row] as string),
      animate: frame.animate,
    },
  );
  const points = series.flatMap(({ key, index }, s) =>
    rows.flatMap((row, i) => {
      const y = values[s]?.[i] ?? null;
      return y === null ? [] : [{ id: `${key} ${row}`, x: frame.x(row), y, series: index }];
    }),
  );
  return <ChartPoints points={points} />;
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function CombinedChart(
  {
    data,
    series,
    endAxis,
    curve = "linear",
    dots = "none",
    fill = "pattern",
    barSize = "auto",
    hiddenSeries,
    defaultHiddenSeries = [],
    onHiddenSeriesChange,
    valueAxis,
    format,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  // Held here and not in the frame, because the second axis goes with the last of its series.
  const panel = useContext(ChartPanelContext);
  const group = useContext(ChartGroupContext);
  const [hidden, setHidden] = useOwnState(
    hiddenSeries ??
      panel?.hiddenSeries ??
      (props.group === false ? undefined : group?.hiddenSeries),
    defaultHiddenSeries,
    onHiddenSeriesChange,
  );
  const ends = series.some(({ key, axis }) => axis === "end" && !hidden.includes(key));

  // With an empty title the samples of its series stand above an axis: nobody could tell otherwise what is read where.
  const untitled = valueAxis?.hidden ? undefined : "";
  const startFormat = series.find(({ axis }) => axis !== "end")?.format;

  const bars = keysOf(series, "bar");
  const lines = keysOf(series, "line");
  const areas = keysOf(series, "area");
  const points = keysOf(series, "points");

  // Each bar that stands beside the others, with the parts it is made of. Two axes can't share one.
  const stacks = new Map<string, string[]>();
  for (const { key, type, stack, axis = "start" } of series) {
    if (type !== "bar") continue;
    const name = stack === undefined ? `bar ${key}` : `${axis} ${stack}`;
    stacks.set(name, [...(stacks.get(name) ?? []), key]);
  }
  const piled = stacks.size < bars.length;

  const spansOf = (shown: readonly number[]) => {
    const all = shown.map((s) =>
      data.map((row): StackSpan | null => {
        const value = readValue(row, series[s]?.key ?? "");
        return value === null ? null : { from: 0, to: value };
      }),
    );
    for (const keys of stacks.values()) {
      const own = shown.flatMap((s, i) => (keys.includes(series[s]?.key ?? "") ? [i] : []));
      const placed = stackValues(
        own.map((i) => (all[i] ?? []).map((span) => span?.to ?? null)),
        { offset: "sign" },
      );
      own.forEach((i, layer) => {
        all[i] = data.map((_, row) => (all[i]?.[row] ? (placed[layer]?.[row] ?? null) : null));
      });
    }
    return all;
  };

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={props.index as never}
      series={series.map(({ key, label, color, format: own, type, axis }) => ({
        key: key as never,
        label,
        color,
        // The frame's format is the axis's, which isn't that of a series without one.
        format: own ?? (axis === "end" ? endAxis?.format : undefined) ?? format ?? {},
        swatch: swatches[type],
        axis: ends ? axis : "start",
      }))}
      mode={bars.length > 0 ? "band" : "point"}
      spans={piled ? spansOf : undefined}
      valueAxis={ends ? { ...valueAxis, title: valueAxis?.title ?? untitled } : valueAxis}
      secondAxis={ends ? { ...endAxis, title: endAxis?.title ?? untitled } : undefined}
      format={format ?? startFormat}
      hiddenSeries={hidden}
      onHiddenSeriesChange={setHidden}
    >
      <ChartPlot>
        {areas.length > 0 ? (
          <>
            <ChartAreas keys={areas} curve={curve} />
            <ChartLines keys={areas} curve={curve} />
          </>
        ) : null}
        {piled ? (
          <Stacks stacks={[...stacks.values()]} fill={fill} barSize={barSize} />
        ) : bars.length > 0 ? (
          <ChartBars keys={bars} fill={fill} barSize={barSize} />
        ) : null}
        {lines.length > 0 ? (
          <>
            {bars.length > 0 ? <Edges keys={lines} curve={curve} /> : null}
            <ChartLines keys={lines} curve={curve} points={dots} />
          </>
        ) : null}
        {points.length > 0 ? <Marks keys={points} /> : null}
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** Bars, lines, areas and points over the same rows, on one or two value axes. */
export const CombinedChart = Chart as unknown as <T extends object>(
  props: CombinedChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
