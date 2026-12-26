"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
} from "react";
import {
  type ChartFrameView,
  type ChartGivenDetail,
  type ChartSeriesView,
  drawnRows,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { readRows } from "../../lib/chart-row-names.js";
import { sampleLines, type TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import {
  type ChartCurve,
  type Layer,
  layerPaths,
  layerPolygons,
  type StackSpan,
} from "../../lib/chart-shapes.js";
import { fillTemplate, summarizeSeries } from "../../lib/chart-summary.js";
import { tooltipLines } from "../../lib/chart-tooltip-lines.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  type NumericKey,
  type Point,
  readValue,
  round,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartLines } from "./chart-lines.js";

/** One band: the fields with its two ends, whichever is the larger, its name, and an optional colour. */
export interface RangeAreaChartRange<K extends string = string> {
  /** Tells it apart from the others, and from the lines. */
  key: string;
  label: string;
  low: K;
  high: K;
  color?: string | undefined;
}

/** A row that lacks one of a band's ends breaks that band. Values are never made up between two rows. */
export interface RangeAreaChartOwnProps<T extends object = object> extends ChartBaseProps<T> {
  /** One row for each moment. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** The bands. Nested ones go from the widest to the narrowest. */
  ranges: readonly RangeAreaChartRange<NumericKey<T>>[];
  /** What is drawn over the bands: one line, or several. */
  line?: ChartSeries<NumericKey<T>> | readonly ChartSeries<NumericKey<T>>[] | undefined;
  /**
   * The bands lie within each other, such as 90% and 50% of a forecast: one colour that grows stronger. They open from the
   * line's last value before the first of them. Default false.
   */
  nested?: boolean | undefined;
  /** Default "linear". */
  curve?: Extract<ChartCurve, "smooth" | "linear" | "step"> | undefined;
  /** Draws a line along both ends of each band. Default false; bands that aren't nested always have them. */
  edges?: boolean | undefined;
  /** Writes the highest and the lowest value of the bands at their places. Default "none". */
  labels?: "none" | "extremes" | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** Whether the value axis fits the data, or always has zero. Default "data". */
  baseline?: "data" | "zero" | undefined;
  /** Headers of the table's two columns for each band, with a place for {name}. Default "{name}, low" and "{name}, high". */
  lowLabel?: string | undefined;
  highLabel?: string | undefined;
}

export type RangeAreaChartProps<T extends object = object> = RangeAreaChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<RangeAreaChartOwnProps<object>, "index" | "ranges" | "line" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    ranges: readonly RangeAreaChartRange[];
    line?: ChartSeries | readonly ChartSeries[] | undefined;
    idKey?: never | undefined;
  };

/** Most points of one edge, as in Chart Lines. */
const MOST = 500;

/** How much of the colour shows where `count` bands lie in one another, from the outermost in. */
const strengths = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    count === 1 ? 0.24 : 0.18 + i * Math.min(0.2, 0.44 / (count - 1)),
  );
const tint = (color: string, share: number) =>
  `color-mix(in oklab, ${color} ${round(share * 100)}%, var(--card, Canvas))`;

type Spans = readonly (StackSpan | null)[];

interface BandsProps {
  /** For each band: its place among the frame's series, its own colour, and how much of that shows. 0 is a pattern. */
  bands: readonly { series: number; color: string; share: number }[];
  /** Whether each lies on the one before it. */
  nested: boolean;
  /** The place of the line that a fan opens from. */
  from: number | null;
  curve: ChartCurve;
  edges: boolean;
}

/** From where to where a band goes on each row. In a fan the row before the first one is where it opens, without a width. */
function opened(frame: ChartFrameView, series: number, from: number | null): Spans {
  const spans = frame.order.map((row) => frame.spanAt(series, row));
  const first = spans.findIndex((span) => span !== null);
  const before = first > 0 ? frame.order[first - 1] : undefined;
  const value =
    from === null || before === undefined ? null : (frame.values[from]?.[before] ?? null);
  if (value !== null) spans[first - 1] = { from: value, to: value };
  return spans;
}

function Bands({ bands, nested, from, curve, edges }: BandsProps) {
  const frame = useChartFrame("RangeAreaChart");
  const { slot, order } = frame;
  const shown = bands.filter(({ series }) => !frame.series[series]?.hidden);
  // What is laid on the band below, so that the two together are as strong as the sample in the legend.
  const alphas = shown.map(({ share }, i) => {
    const below = nested ? (shown[i - 1]?.share ?? 0) : 0;
    return 1 - (1 - share) / (1 - below);
  });
  const rows = drawnRows(frame);
  const placeOf = new Map(order.map((row, i) => [row, i]));
  const spans = shown.map(({ series }) => opened(frame, series, from));
  const ends = (end: "from" | "to") =>
    spans.map((list) =>
      rows.map((row) => {
        const span = list[placeOf.get(row) as number];
        return span ? frame.y(span[end]) : null;
      }),
    );
  const names = shown.map(({ series }) => frame.series[series]?.key ?? "");
  // Both edges move in one go.
  const { values, reveal } = useChartMotion([...ends("from"), ...ends("to")], {
    ref: frame.plotRef,
    series: [...names.map((key) => `low ${key}`), ...names.map((key) => `high ${key}`)],
    keys: rows.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const xs = rows.map((row) => frame.x(row));
  const lines = values.map((list) => xs.map((x, i) => ({ x, y: list[i] ?? null })));
  // All edges keep the same rows, or two of a fan could cross.
  const kept = new Set(sampleLines(lines, MOST));

  const layers: (Layer & { band: number })[] = [];
  const alone: { band: number; x: number; low: number; high: number }[] = [];
  shown.forEach((_, band) => {
    const [low, high] = [lines[band] ?? [], lines[shown.length + band] ?? []];
    const there = (i: number) =>
      low[i]?.y != null && high[i]?.y != null && !Number.isNaN(xs[i] as number);
    for (let start = 0; start < rows.length; start++) {
      if (!there(start)) continue;
      let end = start;
      while (end + 1 < rows.length && there(end + 1)) end++;
      if (end === start) {
        const x = xs[start] as number;
        if (x >= -1e-6 && x <= 100 + 1e-6) {
          alone.push({
            band,
            x,
            low: low[start]?.y as number,
            high: high[start]?.y as number,
          });
        }
      } else {
        const pointsOf = (list: typeof low) =>
          list.filter(
            (_, i) => i >= start && i <= end && (kept.has(i) || i === start || i === end),
          ) as Point[];
        layers.push({ band, upper: pointsOf(high), lower: pointsOf(low) });
      }
      start = end;
    }
  });
  const paths = layerPaths(layers, curve);
  const patterned = layers.some(({ band }) => shown[band]?.share === 0);
  const polygons = patterned ? layerPolygons(layers, curve) : [];
  const pathOf = (band: number, part: "band" | "upper" | "lower") =>
    layers.map((layer, i) => (layer.band === band ? (paths[i]?.[part] ?? "") : "")).join("");
  const viewOf = (band: number) => frame.series[shown[band]?.series ?? -1] as ChartSeriesView;
  const faded = (band: number) =>
    cn(
      "transition-opacity duration-150 motion-reduce:transition-none",
      viewOf(band).dimmed && "opacity-20",
    );
  const clip: CSSProperties | undefined =
    reveal < 1 ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem -1rem)` } : undefined;
  const svg = {
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    className: "absolute inset-0 size-full overflow-visible",
  } as const;

  return (
    <div data-slot={`${slot}-bands`} aria-hidden="true" className="absolute inset-0" style={clip}>
      <svg {...svg} aria-hidden="true" data-slot={`${slot}-fills`}>
        {shown.map(({ color, share }, band) =>
          share > 0 ? (
            <path
              key={names[band]}
              data-slot={`${slot}-band-fill`}
              data-series={names[band]}
              d={pathOf(band, "band")}
              fillOpacity={round(alphas[band] as number)}
              className={cn("fill-(--chart-color) forced-colors:fill-none", faded(band))}
              style={colorOf(color)}
            />
          ) : null,
        )}
      </svg>
      {layers.map(({ band }, i) =>
        shown[band]?.share === 0 ? (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: pieces between gaps are positions
            key={`${names[band]} ${i}`}
            data-slot={`${slot}-band-fill`}
            data-series={names[band]}
            className={cn(
              "absolute inset-0 [print-color-adjust:exact]",
              viewOf(band).areaFill,
              faded(band),
            )}
            style={{ ...colorOf(shown[band]?.color ?? ""), clipPath: polygons[i] }}
          />
        ) : null,
      )}
      {/* After all fills, so that both ends of a band are seen where another lies on it. */}
      <svg {...svg} aria-hidden="true" data-slot={`${slot}-edges`}>
        {shown.map(({ color }, band) => (
          <path
            key={names[band]}
            data-slot={`${slot}-edge`}
            data-series={names[band]}
            d={`${pathOf(band, "upper")}${pathOf(band, "lower")}`}
            strokeWidth={1.5}
            strokeLinejoin="round"
            // Without colours there are no fills, and the edges are all there is of a band.
            className={cn(
              "fill-none [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]",
              edges && "stroke-(--chart-color)",
              faded(band),
            )}
            style={colorOf(color)}
          />
        ))}
      </svg>
      {/* One row has no width, so it is a column: a broad one by itself, and a narrow one between two gaps. */}
      {alone.map(({ band, x, low, high }) => (
        <span
          key={`${names[band]} ${round(x)}`}
          data-slot={`${slot}-column`}
          data-series={names[band]}
          className={cn(
            "absolute min-h-0.5 -translate-x-1/2 rounded-xs border border-(--chart-color) bg-[color-mix(in_oklab,var(--chart-color)_30%,transparent)] [print-color-adjust:exact] forced-colors:border-[CanvasText]",
            rows.length === 1 ? "w-12" : "w-1.5",
            faded(band),
          )}
          style={{
            ...colorOf(shown[band]?.color ?? ""),
            left: `${round(x)}%`,
            top: `${round(high)}%`,
            height: `${round(low - high)}%`,
          }}
        />
      ))}
    </div>
  );
}

/** The highest and the lowest value of the bands, above and below their places. */
function Extremes({ bands }: { bands: readonly number[] }) {
  const { slot, visible, series, spanAt, x, y, formatValue } = useChartFrame("RangeAreaChart");
  let high: { row: number; value: number } | null = null;
  let low: { row: number; value: number } | null = null;
  for (const band of bands) {
    if (series[band]?.hidden) continue;
    for (const row of visible) {
      const span = spanAt(band, row);
      if (!span) continue;
      if (!high || span.to > high.value) high = { row, value: span.to };
      if (!low || span.from < low.value) low = { row, value: span.from };
    }
  }
  if (!high || !low) return null;
  return [
    { ...high, end: "high", shift: "calc(-100% - 2px)" },
    { ...low, end: "low", shift: "2px" },
  ].map(({ row, value, end, shift }) => (
    <span
      key={end}
      data-slot={`${slot}-extreme`}
      data-end={end}
      aria-hidden="true"
      className="absolute whitespace-nowrap font-medium text-foreground tabular-nums leading-4 [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]"
      style={{
        left: `${round(x(row))}%`,
        top: `${round(y(value))}%`,
        translate: `${centredInside(x(row))} ${shift}`,
      }}
    >
      <bdi suppressHydrationWarning>{formatValue(value)}</bdi>
    </span>
  ));
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function RangeAreaChart(
  {
    data,
    index,
    ranges,
    line,
    nested = false,
    curve = "linear",
    edges = false,
    labels = "none",
    baseline = "data",
    lowLabel = "{name}, low",
    highLabel = "{name}, high",
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const {
    format,
    noValueLabel = "No data",
    indexScale,
    timeZone,
    text: words,
    size = "md",
  } = props;
  const locale = useFormatLocale(props.locale);
  const lines = line === undefined ? [] : Array.isArray(line) ? line : [line as ChartSeries];
  const lineValues = lines.map(({ key }) => data.map((row) => readValue(row, key)));
  const spans = ranges.map(({ low, high }) =>
    data.map((row): StackSpan | null => {
      const [a, b] = [readValue(row, low), readValue(row, high)];
      // Swapped where they come the wrong way round: a ribbon would be twisted.
      return a === null || b === null ? null : { from: Math.min(a, b), to: Math.max(a, b) };
    }),
  );

  // One band, or one fan, is a shade of the first line. Several bands by themselves each have a colour and a pattern.
  const several = ranges.length > 1 && !nested;
  const own = strengths(ranges.length);
  const bands = ranges.map((range, i) => {
    const place = lines.length + i;
    const color = several
      ? seriesStyle(place, range.color).color
      : (range.color ?? ranges[0]?.color ?? seriesStyle(0, lines[0]?.color).color);
    const share = several ? 0.24 : (own[i] ?? 0);
    return {
      series: place,
      color,
      share: several && place > 0 ? 0 : share,
      sample: several ? color : tint(color, share),
    };
  });
  const series = [
    ...lines.map(({ key, label, color }) => ({ key, label, color, swatch: "line" as const })),
    ...ranges.map(({ key, label }, i) => ({
      key,
      label,
      color: bands[i]?.sample,
      swatch: several
        ? lines.length + i > 0
          ? ("bar" as const)
          : ("area" as const)
        : ("cell" as const),
    })),
  ];

  const all = [...lineValues, ...spans.map((list) => list.map((span) => span?.to ?? null))];
  const known = spans.flat().filter((span) => span !== null);
  const number = exactFormat(
    [...lineValues.flat(), ...known.flatMap(({ from, to }) => [from, to])],
    locale,
    format,
  );
  const write = (value: number | null | undefined) =>
    value == null ? noValueLabel : number.format(value);
  const between = words?.between ?? "{from} to {to}";
  const details = (row: number): ChartGivenDetail[] => [
    ...ranges.map(({ key, label }, i) => {
      const span = spans[i]?.[row] ?? null;
      return {
        key,
        label,
        value: span?.to ?? null,
        text: span
          ? fillTemplate(between, { from: write(span.from), to: write(span.to) })
          : noValueLabel,
        series: lines.length + i,
      };
    }),
    ...lines.map(({ key, label }, i) => ({
      key,
      label,
      value: lineValues[i]?.[row] ?? null,
      text: write(lineValues[i]?.[row]),
      series: i,
    })),
  ];

  const { names, order } = readRows(data, index, { kind: indexScale, locale, timeZone });
  const summary = (shown: readonly number[]) => {
    const seen = shown.filter((s) => s < lines.length);
    return [
      seen.length > 0
        ? summarizeSeries(
            order.map((row) => names[row] as string),
            seen.map((s) => ({ label: lines[s]?.label ?? "" })),
            seen.map((s) => order.map((row) => lineValues[s]?.[row] ?? null)),
            { formatValue: write, text: words },
          )
        : "",
      ...shown.flatMap((s) => {
        const list = (spans[s - lines.length] ?? []).filter((span) => span !== null);
        if (list.length === 0) return [];
        const from = list.reduce(
          (least, span) => Math.min(least, span.from),
          Number.POSITIVE_INFINITY,
        );
        const to = list.reduce((most, span) => Math.max(most, span.to), Number.NEGATIVE_INFINITY);
        const range = fillTemplate(between, { from: write(from), to: write(to) });
        return `${ranges[s - lines.length]?.label}: ${range}.`;
      }),
    ]
      .filter(Boolean)
      .join(" ");
  };

  // Room for the two numbers above and below the bands.
  const reach: number[] = [];
  if (labels === "extremes" && known.length > 0) {
    const low = known.reduce((least, { from }) => Math.min(least, from), Number.POSITIVE_INFINITY);
    const high = known.reduce((most, { to }) => Math.max(most, to), Number.NEGATIVE_INFINITY);
    const room = (high - low) * { sm: 0.2, md: 0.12, lg: 0.07 }[size];
    reach.push(low - room, high + room);
  }

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot="range-area-chart"
      className={cn(tooltipLines, className)}
      data={data}
      index={index as never}
      series={series as never}
      values={all}
      spans={(shown) =>
        shown.map((s) =>
          s < lines.length
            ? (lineValues[s] ?? []).map((value) =>
                value === null ? null : { from: value, to: value },
              )
            : (spans[s - lines.length] ?? []),
        )
      }
      baseline={baseline}
      // A dot marks a value of a line. Without lines there would be one at the upper end of a band.
      activeDots={lines.length > 0}
      reach={reach}
      details={details}
      summaryText={summary}
      table={{
        head: [
          props.indexLabel ?? index,
          ...ranges.flatMap(({ label: name }) => [
            fillTemplate(lowLabel, { name }),
            fillTemplate(highLabel, { name }),
          ]),
          ...lines.map(({ label }) => label),
        ],
        rows: names.map((header, row) => ({
          header,
          cells: [
            ...spans.flatMap((list) => [write(list[row]?.from), write(list[row]?.to)]),
            ...lineValues.map((list) => write(list[row])),
          ],
        })),
      }}
    >
      <ChartPlot>
        <Bands
          bands={bands}
          nested={nested}
          from={nested && lines.length > 0 ? 0 : null}
          curve={curve}
          edges={edges || several}
        />
        {lines.length > 0 ? <ChartLines keys={lines.map(({ key }) => key)} curve={curve} /> : null}
        {labels === "extremes" ? <Extremes bands={bands.map((band) => band.series)} /> : null}
      </ChartPlot>
      {children}
    </ChartFrame>
  );
});

/** A low and a high for each moment, as a band, with lines over it: temperatures, limits, a forecast that opens like a fan. */
export const RangeAreaChart = Chart as unknown as <T extends object>(
  props: RangeAreaChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
