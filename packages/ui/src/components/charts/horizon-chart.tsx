"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type ChartFrameView,
  drawnRows,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { footHeight } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { readRows } from "../../lib/chart-row-names.js";
import { sampleLine, type TimeKey } from "../../lib/chart-sampling.js";
import type { IndexScaleKind } from "../../lib/chart-scales.js";
import {
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  tickFormat,
} from "../../lib/chart-utils.js";
import {
  bandColor,
  bandWidth,
  foldedLayers,
  foldedShape,
  type HorizonBands,
  knownShape,
  pieces,
  reachOf,
} from "../../lib/horizon-chart-bands.js";
import type { ChartAnnotation } from "./chart-annotations.js";
import { ChartIndexAxis, type ChartIndexAxisProps } from "./chart-axis.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartScaleLegend, type ChartScaleLegendProps } from "./chart-scale-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";

// Physical sides: left-0.5 left-auto left-full right-full pr-2 pl-2. A plot runs from left to right on every page, with the names at its start and the values at its end.

const slot = "horizon-chart";

/** One thin row: the number field it reads, and its name. */
export interface HorizonChartSeries<K extends string = string> {
  key: K;
  label: string;
}

/** What can be marked: times. A value has no height of its own in a row that is folded. */
export type HorizonChartAnnotation =
  | Extract<ChartAnnotation, { type: "event" }>
  | (Extract<ChartAnnotation, { type: "line" | "band" }> & { axis: "index" });

export interface HorizonChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    | "animate"
    | "annotations"
    | "grid"
    | "guide"
    | "indexAxis"
    | "legend"
    | "legendPlacement"
    | "rowWidth"
    | "size"
    | "tooltip"
    | "valueAxis"
  > {
  /** One row for each moment. */
  data: readonly T[];
  /** The field that names the moments. */
  index: LabelKey<T> | TimeKey<T>;
  /** What is watched, one thin row for each. */
  series: readonly HorizonChartSeries<NumericKey<T>>[];
  /** Moments one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** Into how many bands the values are cut. More show more detail, and take longer to read. Default 3. */
  bands?: HorizonBands | undefined;
  /** How much one band holds, for limits that stay as the data moves on. Default a round number that fits the data. */
  bandSize?: number | undefined;
  /** The same bands for all rows, which can then be compared, or for each row its own. Default "shared". */
  scale?: "shared" | "own" | undefined;
  /** The value that the bands are counted from: up in the first colour, and down in the second. Default 0. */
  center?: number | undefined;
  /** Values below the center rise from the row's lower edge as the others do, or hang from its upper one. Default "mirror". */
  negative?: "mirror" | "offset" | undefined;
  /** 20, 28 or 40px high. Default "md". */
  rowHeight?: "sm" | "md" | "lg" | undefined;
  /** Writes each row's latest value at its end, or the one at the moment one is on. Default true. */
  showValue?: boolean | undefined;
  /** As given, the highest latest value first, or the furthest from the center first. Default "given". */
  sort?: "given" | "last" | "peak" | undefined;
  /** Any CSS colours for what is above the center and below it. Default var(--chart-1) and var(--chart-2). */
  colors?: readonly [above: string, below: string] | undefined;
  /** Writes above the rows what the colours stand for. Default true. */
  help?: boolean | undefined;
  /** The key's sentence. By default it says what a stronger colour is, and what stripes and own scales mean. */
  helpText?: string | undefined;
  /** The ends of the key where each row has bands of its own. Default ["Low", "High"]. */
  keyWords?: readonly [string, string] | undefined;
  /** What a screen reader says of a band in the key. Default "0 to 40", and "80 and over" for one without an end. */
  rangeLabel?: ChartScaleLegendProps["rangeLabel"] | undefined;
  /** The names of the moments, above the rows: which show, a title and pictures. */
  indexAxis?: Omit<ChartIndexAxisProps, "angle" | "group"> | undefined;
  /** Shows the value of the row and the moment one is on. Default true. */
  tooltip?: boolean | undefined;
  /** Events, and lines and shaded stretches at moments. */
  annotations?: readonly HorizonChartAnnotation[] | undefined;
}

export type HorizonChartProps<T extends object = object> = HorizonChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

/** The props with the row type erased, which `forwardRef` needs: the exported chart is cast back to its generic form. */
type ErasedProps = Omit<HorizonChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly HorizonChartSeries[];
    idKey?: string | undefined;
  };

/** The height of a row in rem, and the room between two. */
const heights = { sm: 1.25, md: 1.75, lg: 2.5 } as const;
const GAP = 0.125;
/** Most points of one row: more can't be seen, and take a phone long to draw. */
const MOST = 500;

/** Stripes that let through what lies behind the chart, so that they show on every surface and without colours. */
const stripes =
  "[mask-image:repeating-linear-gradient(-45deg,black_0_3px,rgb(0_0_0/0.4)_3px_4.5px)]";

/** The same on the first swatches of the key, by a variable on their steps: those of the bands below the center. */
const stripedKey = {
  2: "[&_li:nth-child(-n+2)]:[--glowyx-horizon-chart-stripes:repeating-linear-gradient(-45deg,black_0_3px,rgb(0_0_0/0.4)_3px_4.5px)]",
  3: "[&_li:nth-child(-n+3)]:[--glowyx-horizon-chart-stripes:repeating-linear-gradient(-45deg,black_0_3px,rgb(0_0_0/0.4)_3px_4.5px)]",
  4: "[&_li:nth-child(-n+4)]:[--glowyx-horizon-chart-stripes:repeating-linear-gradient(-45deg,black_0_3px,rgb(0_0_0/0.4)_3px_4.5px)]",
} as const;

/** How the rows lie and fold. The parts below get it from the chart. */
interface Folding {
  bands: HorizonBands;
  center: number;
  negative: "mirror" | "offset";
  colors: readonly [string, string];
  /** The width of a band, for the place of a series. */
  widthOf(series: number): number;
  /** The places of those that show, from the top down. */
  arrange(shown: readonly number[]): readonly number[];
  /** The height of a row in rem. */
  height: number;
}

const lanesOf = (frame: ChartFrameView, { arrange }: Folding) =>
  arrange(frame.series.flatMap((item) => (item.hidden ? [] : [item.index])));

/** Where a row lies, in percent of all of them. */
const placeOf = (lane: number, count: number, height: number) => {
  const all = count * (height + GAP) - GAP;
  return {
    top: `${round(((lane * (height + GAP)) / all) * 100)}%`,
    height: `${round((height / all) * 100)}%`,
  };
};

function Lanes({ folding }: { folding: Folding }) {
  const frame = useChartFrame("HorizonChart");
  const { bands, center, negative, colors, widthOf, height } = folding;
  const lanes = lanesOf(frame, folding);
  const rows = drawnRows(frame);
  const id = useId();
  return (
    <>
      {lanes.map((s, lane) => {
        const width = widthOf(s);
        const values = frame.values[s] ?? [];
        const all = rows.map((row) => {
          const value = values[row] ?? null;
          return { x: frame.x(row), y: value === null ? null : (value - center) / width };
        });
        const { low, high } = reachOf(all.map(({ y }) => y));
        const list = pieces(sampleLine(all, MOST).map((i) => all[i] as (typeof all)[number]));
        const sides = [
          { below: false, layers: foldedLayers(colors[0], high, bands, "above") },
          { below: true, layers: foldedLayers(colors[1], -low, bands, negative) },
        ];
        return (
          <div
            key={frame.series[s]?.key}
            data-slot={`${slot}-lane`}
            data-series={frame.series[s]?.key}
            aria-hidden="true"
            className="absolute inset-x-0 overflow-hidden"
            style={placeOf(lane, lanes.length, height)}
          >
            {sides.some(({ layers }) => layers.length > 0) ? (
              <svg data-slot={`${slot}-shape`} aria-hidden="true" className="absolute size-0">
                {/* Once for the row, and not for each of its layers. */}
                <defs>
                  <path id={`${id}-${s}`} d={foldedShape(list)} />
                </defs>
              </svg>
            ) : null}
            {sides.map(({ below, layers }) =>
              layers.length > 0 ? (
                <svg
                  key={String(below)}
                  data-slot={`${slot}-side`}
                  data-below={below ? "" : undefined}
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className={cn("absolute inset-0 size-full overflow-hidden", below && stripes)}
                >
                  {layers.map(({ transform, color }) => (
                    <use
                      key={transform}
                      data-slot={`${slot}-layer`}
                      href={`#${id}-${s}`}
                      transform={transform}
                      style={{ fill: color }}
                    />
                  ))}
                </svg>
              ) : null,
            )}
            {list.length > 0 ? (
              <span
                data-slot={`${slot}-base`}
                className="absolute inset-x-0 bottom-0 h-px bg-foreground/35 [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                // Zero has this line, and a gap has nothing.
                style={{ clipPath: knownShape(list) }}
              />
            ) : null}
          </div>
        );
      })}
    </>
  );
}

const bar =
  "[position:sticky] top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-1 h-(--chart-foot)";
/** As wide as the rows with their names and values. */
const sides = {
  marginLeft: "calc(-1 * var(--chart-names-start))",
  marginRight: "calc(-1 * var(--chart-names-end))",
};

/** The key, and the names of the moments, which stay in sight while the rows scroll by. */
function Head({
  axis,
  children,
}: {
  axis: NonNullable<ErasedProps["indexAxis"]>;
  children: ReactNode;
}) {
  const { indexTicks } = useChartFrame("HorizonChart");
  const foot = footHeight({
    labels: axis.labels,
    icons: axis.icons !== undefined,
    majors: indexTicks.some(({ major }) => major !== undefined),
    title: axis.title !== undefined,
  });
  const room = { marginTop: `${-foot}rem`, "--chart-foot": `${foot}rem` } as CSSProperties;
  return (
    <>
      <div data-slot={`${slot}-head`} className="[grid-area:above]">
        {children}
        <div data-slot={`${slot}-axis-room`} style={{ height: `${foot}rem` }} />
      </div>
      {foot > 0 ? (
        <>
          {/* Shows only once the names have left their place and lie on the rows: before, it would be a stripe on any page that isn't as white as a card. */}
          <div
            data-slot={`${slot}-axis-cover`}
            className="pointer-events-none [grid-area:plot]"
            style={{ ...room, clipPath: `inset(${foot + GAP}rem -20rem 0)` }}
          >
            <div data-slot={`${slot}-axis-back`} className={cn(bar, "bg-card")} style={sides} />
          </div>
          <div
            data-slot={`${slot}-axis`}
            className="pointer-events-none [grid-area:plot]"
            style={room}
          >
            <div data-slot={`${slot}-axis-bar`} className={bar}>
              <ChartIndexAxis {...axis} />
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}

interface ReadingProps {
  folding: Folding;
  showValue: boolean;
  tooltip: boolean;
  words: readonly [highest: string, lowest: string];
  children: ReactNode;
}

/** The two rows with the highest and the lowest value at a moment. */
function endsAt(
  values: readonly (readonly (number | null)[])[],
  shown: readonly number[],
  row: number,
): number[] {
  const known = shown.filter((s) => (values[s]?.[row] ?? null) !== null);
  if (known.length === 0) return [];
  const numberOf = (s: number) => values[s]?.[row] as number;
  const highest = known.reduce((best, s) => (numberOf(s) > numberOf(best) ? s : best));
  const lowest = known.reduce((best, s) => (numberOf(s) < numberOf(best) ? s : best));
  return highest === lowest ? [highest] : [highest, lowest];
}

/** The names and the values beside the rows, and what the reader is on. */
function Reading({ folding, showValue, tooltip, words, children }: ReadingProps) {
  const frame = useChartFrame("HorizonChart");
  const { row, series: walked, own, cursor } = useChartActive("HorizonChart");
  const { plotRef, addPlotHandlers, series, visible } = frame;
  const { height, center, colors } = folding;
  const lanes = lanesOf(frame, folding);
  const count = lanes.length;

  const [met, setMet] = useState(0);
  useEffect(() => {
    const onPointer = ({ clientY }: PointerEvent) => {
      const box = plotRef.current?.getBoundingClientRect();
      if (box && box.height > 0) {
        const lane = Math.floor(((clientY - box.top) / box.height) * count);
        setMet(Math.min(count - 1, Math.max(0, lane)));
      }
    };
    return addPlotHandlers({ pointermove: onPointer, pointerdown: onPointer });
  }, [plotRef, addPlotHandlers, count]);

  const on =
    row === null || !own ? undefined : cursor.byPointer ? lanes[met] : (walked ?? undefined);
  const lane = on === undefined ? -1 : lanes.indexOf(on);
  const at = row ?? visible[visible.length - 1] ?? -1;
  const valueAt = (s: number, of: number) => frame.values[s]?.[of] ?? null;
  const itemOf = (s: number, of: number, note?: string) => {
    const value = valueAt(s, of);
    return {
      key: series[s]?.key,
      label: series[s]?.label ?? "",
      value: value === null ? frame.noValueLabel : frame.formatValue(value, s),
      color: colors[value !== null && value < center ? 1 : 0],
      swatch: value === null ? undefined : ("cell" as const),
      note,
    };
  };
  const all = count * (height + GAP) - GAP;

  // A chart of fifty rows is higher than the window: the one that the keyboard goes to comes into view.
  const markRef = useRef<HTMLSpanElement>(null);
  const { byPointer } = cursor;
  useEffect(() => {
    if (lane >= 0 && !byPointer) {
      markRef.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }, [lane, byPointer]);

  return (
    <>
      <div
        data-slot={`${slot}-reading`}
        // Table and slider say the names and the values.
        aria-hidden="true"
        className="pointer-events-none relative mt-2 [grid-area:plot]"
        // The chart is as high as its rows. Without one there is a sentence to read.
        style={{ minHeight: `${count > 0 ? all : 3}rem` }}
      >
        {lanes.map((s, i) => {
          const value = valueAt(s, at);
          const place = placeOf(i, count, height);
          return (
            <div
              key={series[s]?.key}
              data-slot={`${slot}-row`}
              data-active={i === lane ? "" : undefined}
              className="absolute inset-x-0 text-muted-foreground data-active:font-medium data-active:text-foreground"
              style={place}
            >
              <span
                data-slot={`${slot}-name`}
                dir="ltr"
                className={cn(
                  "absolute inset-y-0 flex items-center",
                  // Beside the values a phone has no room for them, so they lie on the oldest part of their row.
                  showValue
                    ? "left-0.5 max-w-1/2 @md:right-full @md:left-auto @md:w-(--chart-names-start) @md:max-w-none @md:justify-end @md:pr-2"
                    : "right-full w-(--chart-names-start) justify-end pr-2",
                )}
              >
                <bdi
                  data-slot={`${slot}-name-text`}
                  className={cn(
                    "min-w-0 truncate",
                    showValue &&
                      "rounded-sm bg-card/85 px-1 text-foreground leading-4 [print-color-adjust:exact] @md:bg-transparent @md:px-0 @md:text-inherit",
                  )}
                >
                  {series[s]?.label}
                </bdi>
              </span>
              {showValue ? (
                <span
                  data-slot={`${slot}-value`}
                  dir="ltr"
                  className="absolute inset-y-0 left-full flex w-(--chart-names-end) items-center justify-end whitespace-nowrap pl-2 text-foreground tabular-nums"
                >
                  <bdi suppressHydrationWarning>
                    {value === null ? "–" : frame.formatValue(value, s)}
                  </bdi>
                </span>
              ) : null}
            </div>
          );
        })}
        {lane < 0 ? null : (
          <span
            ref={markRef}
            data-slot={`${slot}-mark`}
            // Clear of the names of the moments above, and with room for the tooltip below.
            className="absolute inset-x-0 -my-px scroll-mt-20 scroll-mb-20 border border-foreground/60 print:hidden"
            style={placeOf(lane, count, height)}
          />
        )}
      </div>
      {children}
      {tooltip && own && row !== null && count > 0 && !Number.isNaN(frame.x(row)) ? (
        <div
          data-slot={`${slot}-tooltip-box`}
          className="pointer-events-none @container relative z-2 mt-2 [grid-area:plot]"
        >
          <ChartTooltip
            x={frame.x(row)}
            y={lane < 0 ? 0 : (((lane + 0.5) * (height + GAP) - GAP / 2) / all) * 100}
            // Half of the row, and the air that a tooltip has elsewhere.
            clear={lane < 0 ? 0 : height * 8 + 6}
            title={frame.rows[row]}
            rows={
              on === undefined
                ? endsAt(frame.values, lanes, row).map((s, i) => itemOf(s, row, words[i]))
                : [itemOf(on, row)]
            }
            note={frame.remarks(row).join(", ")}
          />
        </div>
      ) : null}
    </>
  );
}

interface KeyProps extends Pick<ChartScaleLegendProps, "rangeLabel"> {
  folding: Folding;
  own: boolean;
  /** The lowest and the highest value of all rows. */
  low: number;
  high: number;
  format(value: number): string;
  words: readonly [string, string];
  text: string | undefined;
}

/** What the colours stand for: nobody can guess it who meets this chart for the first time. */
function Key({ folding, own, low, high, format, words, text, rangeLabel }: KeyProps) {
  const { bands, center, negative, colors, widthOf } = folding;
  const width = own ? 1 / bands : widthOf(0);
  const from = own ? 0 : center;
  const below = low < center;
  const above = high > center || !below;
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  const sentence =
    text ??
    [
      "Each row is folded: a value too high for it goes on from the bottom in a stronger colour.",
      own && "Every row has bands of its own size.",
      below &&
        (negative === "offset"
          ? `What hangs from the top in stripes is below ${format(center)}.`
          : `Stripes are values below ${format(center)}.`),
    ]
      .filter(Boolean)
      .join(" ");

  // From the lowest band up. Past the last one a row is full, however much further its value goes.
  const steps = Array.from({ length: bands }, (_, band) => band);
  const [first, end] = [from - bands * width, from + bands * width];
  const edges = [
    ...(below ? steps.map((band) => first + band * width) : []),
    ...(above ? [from, ...steps.map((band) => from + (band + 1) * width)] : [from]),
  ];
  if (!own && low < first) edges[0] = Number.NEGATIVE_INFINITY;
  if (!own && high > end) edges[edges.length - 1] = Number.POSITIVE_INFINITY;
  const shades = (color: string) => steps.map((band) => bandColor(color, band, bands));

  return (
    <div data-slot={`${slot}-help`} className="flex flex-col gap-2 pb-1 text-muted-foreground">
      {sentence ? (
        <p
          data-slot={`${slot}-help-text`}
          dir="auto"
          className="wrap-break-word"
          suppressHydrationWarning
        >
          {sentence}
        </p>
      ) : null}
      <ChartScaleLegend
        slot={`${slot}-key`}
        scale={{
          stepOf: () => null,
          edges,
          colors: [
            ...(below ? shades(colors[1]).reverse() : []),
            ...(above ? shades(colors[0]) : []),
          ],
          onColors: [],
        }}
        format={own ? percent : format}
        labels={own ? "words" : "edges"}
        words={words}
        rangeLabel={rangeLabel}
        className={cn(
          // Without its colours the key would say nothing.
          "[&_[data-slot=horizon-chart-key-swatch]]:forced-color-adjust-none",
          below && [
            stripedKey[bands],
            "[&_[data-slot=horizon-chart-key-swatch]]:[mask-image:var(--glowyx-horizon-chart-stripes,none)]",
          ],
        )}
      />
    </div>
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function HorizonChart(
  {
    data,
    index,
    series: given,
    indexScale = "label",
    bands = 3,
    bandSize = 0,
    scale = "shared",
    center = 0,
    negative = "mirror",
    rowHeight = "md",
    showValue = true,
    sort = "given",
    colors = [seriesStyle(0).color, seriesStyle(1).color],
    help = true,
    helpText,
    keyWords = ["Low", "High"],
    rangeLabel,
    indexAxis = {},
    tooltip = true,
    text,
    format,
    axisFormat,
    locale,
    timeZone,
    idKey,
    value,
    defaultValue,
    onValueChange,
    noValueLabel = "No data",
    style,
    className,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const resolved = useFormatLocale(locale);
  const { names, order } = useMemo(
    () => readRows(data, index, { kind: indexScale, locale: resolved, timeZone }),
    [data, index, indexScale, resolved, timeZone],
  );
  const values = given.map(({ key }) => data.map((row) => readValue(row, key)));
  const reaches = values.map(reachOf);
  const far = reaches.map(({ low, high }) => Math.max(0, high - center, center - low));
  const low = Math.min(center, ...reaches.map((reach) => reach.low));
  const high = Math.max(center, ...reaches.map((reach) => reach.high));

  const fixed = bandSize > 0;
  const own = scale === "own" && !fixed;
  const width = fixed ? bandSize : bandWidth(Math.max(0, ...far), bands);
  const last = order[order.length - 1] ?? -1;
  const rank = (s: number) =>
    (sort === "peak" ? far[s] : values[s]?.[last]) ?? Number.NEGATIVE_INFINITY;
  const height = heights[rowHeight];
  const folding: Folding = {
    bands,
    center,
    negative,
    colors,
    height,
    widthOf: (s) => (own ? bandWidth(far[s] ?? 0, bands) : width),
    arrange: (shown) =>
      sort === "given"
        ? shown
        : [...shown].sort((a, b) => {
            // Not a subtraction: two rows without a value would give NaN.
            const [first, second] = [rank(a), rank(b)];
            return first === second ? 0 : second > first ? 1 : -1;
          }),
  };

  const formats = values.map((line) => exactFormat(line, resolved, format));
  const write = (s: number, number: number | null | undefined) =>
    typeof number === "number" ? (formats[s]?.format(number) ?? "") : noValueLabel;
  const words = [text?.highest ?? "Highest", text?.lowest ?? "Lowest"] as const;
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const isPicked = (row: number) => {
    const from = data[row];
    if (!picks || picked === null || !from) return false;
    const field = (from as Record<string, unknown>)[index];
    const id =
      !idKey && field instanceof Date ? field.toISOString() : labelOf(from, idKey ?? index);
    return id === picked;
  };
  const textAt = (row: number, shown: readonly number[], s: number | null) => {
    const name = names[row] ?? "";
    const say = (at: number) => `${given[at]?.label} ${write(at, values[at]?.[row])}`;
    const ends = endsAt(values, shown, row);
    const all =
      shown.length === 0
        ? (text?.allHidden ?? "Every series is switched off")
        : ends.length > 1
          ? ends.map((at, i) => `${words[i]} ${say(at)}`).join(", ")
          : ends.map(say).join("") || noValueLabel;
    return [
      s === null ? `${name}: ${all}` : `${given[s]?.label}, ${name}: ${write(s, values[s]?.[row])}`,
      ...(isPicked(row) ? [text?.selected ?? "selected"] : []),
    ].join(", ");
  };

  const count = Math.max(1, given.length);
  const room = `${count * (height + GAP)}rem`;
  const blank = reaches.every((reach) => reach.low > reach.high);
  // Some of the values, and those that are most likely the longest: thousands would take long to write.
  const stride = Math.ceil(data.length / 40);
  const widest = values.flatMap((line, s) =>
    [
      reaches[s]?.low,
      reaches[s]?.high,
      line[last],
      ...line.filter((_, row) => row % stride === 0),
    ].flatMap((number) =>
      typeof number === "number" && Number.isFinite(number) ? [write(s, number)] : [],
    ),
  );

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={index as never}
      indexScale={indexScale}
      series={given.map(({ key, label }) => ({ key: key as never, label, color: colors[0] }))}
      values={values}
      // The rows of the drawing are the values of the axis, and Up and Down go through them.
      spans={(shown) => {
        const lanes = folding.arrange(shown);
        return shown.map((s) => {
          const at = count - lanes.indexOf(s) - 0.5;
          return data.map(() => ({ from: at, to: at }));
        });
      }}
      min={0}
      max={count}
      cursor={{ series: true, textAt }}
      valueAxis={{ hidden: true }}
      indexAxis={{ labels: "none" }}
      grid={{ lines: "none" }}
      gutters={{ start: given.map(({ label }) => label), end: showValue ? widest : undefined }}
      size={rowHeight}
      legend={false}
      tooltip={false}
      activeDots={false}
      animate="none"
      text={text}
      format={format}
      locale={locale}
      timeZone={timeZone}
      idKey={idKey as never}
      value={picks ? picked : undefined}
      onValueChange={picks ? setPicked : undefined}
      noValueLabel={noValueLabel}
      // As high as its rows: the frame's plot has a height of its own, and would share it out among them.
      className={cn("h-auto min-h-min [&>[data-slot=horizon-chart-stage]]:basis-auto!", className)}
      // While nothing is there to draw, the placeholder has the room that the rows will take, and "No data" no more than it needs.
      style={blank ? { minHeight: props.loading ? room : `min(${room}, 12rem)`, ...style } : style}
    >
      <ChartPlot>
        <Lanes folding={folding} />
      </ChartPlot>
      <Reading folding={folding} showValue={showValue} tooltip={tooltip} words={words}>
        <Head axis={indexAxis}>
          {help ? (
            <Key
              folding={folding}
              own={own}
              low={low}
              high={high}
              format={(at) => tickFormat(width, resolved, format, axisFormat).format(at)}
              words={keyWords}
              text={helpText}
              rangeLabel={rangeLabel}
            />
          ) : null}
        </Head>
      </Reading>
      {children}
    </ChartFrame>
  );
});

/** Dozens of time series in thin rows: high values are folded into stronger layers. */
export const HorizonChart = Chart as unknown as <T extends object>(
  props: HorizonChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
