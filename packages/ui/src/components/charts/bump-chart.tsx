"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ChartFrameView,
  type ChartSeriesView,
  drawnRows,
  shownSeries,
  useChartActive,
  useChartFrame,
  useOwnState,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type BumpEdges, bumpPaths, fadeMask, nearestLine } from "../../lib/bump-chart-paths.js";
import { linesOf, placesOf, ribbonsOf } from "../../lib/bump-chart-ranks.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import type { TimeKey } from "../../lib/chart-sampling.js";
import { type IndexScaleKind, indexScale as placeRows } from "../../lib/chart-scales.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { formatTime } from "../../lib/chart-time.js";
import {
  type ChartSeries,
  colorOf,
  exactFormat,
  type LabelKey,
  labelOf,
  type NumericKey,
  readValue,
  round,
  valueFormat,
} from "../../lib/chart-utils.js";
import { type ChartBaseProps, ChartFrame, ChartPlot } from "./chart-frame.js";
import { ChartEndLabels } from "./chart-lines.js";
import { MarkAction } from "./mark-action.js";

/** What is ranked: the number field it reads, its name, and an optional colour. */
export type BumpChartSeries<K extends string = string> = ChartSeries<K>;

export interface BumpChartOwnProps<T extends object = object>
  extends Omit<
    ChartBaseProps<T>,
    "valueAxis" | "axisFormat" | "guide" | "value" | "defaultValue" | "onValueChange"
  > {
  /** One row for each period. */
  data: readonly T[];
  /** The field that names the rows. */
  index: LabelKey<T> | TimeKey<T>;
  /** What is ranked. */
  series: readonly BumpChartSeries<NumericKey<T>>[];
  /** Whether the fields hold values, from which the places are worked out, or the places themselves. Default "value". */
  values?: "value" | "rank" | undefined;
  /** Which value comes first. Default "highest". */
  order?: "highest" | "lowest" | undefined;
  /** Lines with a dot for each place, or ribbons as thick as their values. Default "line". */
  variant?: "line" | "ribbon" | undefined;
  /** The last place that is drawn. The table has all. Default 10. */
  top?: number | undefined;
  /** The key of a series, or several, that keep their colour while the others are grey. */
  highlight?: string | readonly string[] | undefined;
  /** The names beside the plot: at both ends, at the last period, or in a legend instead. Default "both". */
  labels?: "both" | "end" | "none" | undefined;
  /** Writes the place into each dot of a line. Default true. */
  showRank?: boolean | undefined;
  /** Default "smooth": every line leaves and reaches its dots level. */
  curve?: "smooth" | "linear" | undefined;
  /** Rows one after the other, or at their true distance by time or number. Default "label". */
  indexScale?: IndexScaleKind | undefined;
  /** The key of the picked series, which stays in front. With it or `onValueChange` lines can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  onValueChange?: ((value: string | null) => void) | undefined;
  /** What the slider says after the first five places. Default "and 7 more". */
  moreText?: ((count: number) => string) | undefined;
  /**
   * What the slider says of the one line that it follows. `change` is how many places it went up, or null when it had
   * none before. Default "Birch: place 2, up 1".
   */
  placeText?: ((name: string, place: number | null, change: number | null) => string) | undefined;
}

export type BumpChartProps<T extends object = object> = BumpChartOwnProps<T> &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

type ErasedProps = Omit<BumpChartOwnProps<object>, "index" | "series" | "idKey"> &
  Omit<PartProps<"figure">, "children" | "defaultValue"> & {
    index: string;
    series: readonly BumpChartSeries[];
    idKey?: never | undefined;
  };

const slot = "bump-chart";
/** More colours than this can't be told apart. */
const COLOURED = 8;
const SPOKEN = 5;
/** Of more periods than this the dots would touch and hide the lines. */
const DOTTED = 60;
const grey = "color-mix(in oklab, var(--muted-foreground) 60%, var(--card, Canvas))";
/** The height of a place, of the plot's surroundings and of the whole chart in rem. */
const heights = {
  sm: { place: 1.125, chart: 10 },
  md: { place: 1.5, chart: 16 },
  lg: { place: 2, chart: 24 },
} as const;
/** About 2px of the plot, in percent. */
const leastRibbon = { sm: 1.8, md: 1, lg: 0.6 } as const;
/** A little more room between the names and the dots at the plot's edge. */
const SPACE = "\u2002";

const plainMore = (count: number) => `and ${count} more`;
function plainPlace(name: string, place: number | null, change: number | null): string {
  if (place === null) return `${name}: not placed`;
  const moved =
    change === null
      ? ""
      : change === 0
        ? ", no change"
        : `, ${change > 0 ? "up" : "down"} ${Math.abs(change)}`;
  return `${name}: place ${place}${moved}`;
}

/** The one that stands out while the others fade, or null. */
const emphasised = ({ series }: ChartFrameView): ChartSeriesView | null =>
  series.some(({ dimmed }) => dimmed) ? (series.find(({ dimmed }) => !dimmed) ?? null) : null;

/** Where the edges of each series are on each row, in percent. A ribbon's span goes from its upper edge to its middle. */
const edgesOf = (
  { spanAt, y }: ChartFrameView,
  series: readonly ChartSeriesView[],
  rows: readonly number[],
): BumpEdges[] =>
  series.map(({ index }) => {
    const spans = rows.map((row) => spanAt(index, row));
    return {
      upper: spans.map((span) => span && y(span.from)),
      lower: spans.map((span) => span && y(2 * span.to - span.from)),
    };
  });

const faded = (item: ChartSeriesView) =>
  cn("transition-opacity duration-150 motion-reduce:transition-none", item.dimmed && "opacity-20");
const glow = {
  filter:
    "drop-shadow(0 0 5px color-mix(in oklab, var(--chart-color) calc(70% * var(--glow-dark, 0)), transparent))",
} as CSSProperties;

interface MarksProps {
  variant: "line" | "ribbon";
  bend: "level" | "linear";
  showRank: boolean;
  /** Dashes tell the lines apart where no names stand beside them. */
  dashed: boolean;
  places: readonly (readonly (number | null)[])[];
  /** The colours of the series when they aren't grey. */
  colors: readonly string[];
  highlighted: readonly string[];
  /** The lowest line. */
  count: number;
}

function Marks({
  variant,
  bend,
  showRank,
  dashed,
  places,
  colors,
  highlighted,
  count,
}: MarksProps) {
  const frame = useChartFrame("BumpChart");
  const { x, locale } = frame;
  const rows = drawnRows(frame);
  const series = shownSeries(frame, undefined, "BumpChart");
  const ribbon = variant === "ribbon";
  const edges = edgesOf(frame, series, rows);
  const { values, reveal } = useChartMotion(
    [...edges.map(({ upper }) => upper), ...edges.map(({ lower }) => lower)],
    {
      ref: frame.plotRef,
      series: ["upper", "lower"].flatMap((edge) => series.map(({ key }) => `${edge} ${key}`)),
      keys: rows.map((row) => frame.ids[row] as string),
      animate: frame.animate,
    },
  );
  const xs = rows.map(x);
  const drawn = series.map((item, s) => {
    const [upper, lower] = [values[s] ?? [], values[series.length + s] ?? []];
    return { item, upper, lower, ...bumpPaths(xs, { upper, lower }, bend, ribbon) };
  });

  const front = emphasised(frame);
  const isFront = (item: ChartSeriesView) =>
    front ? item === front : highlighted.includes(item.key);
  const shade = (item: ChartSeriesView) =>
    colorOf(item === front ? (colors[item.index] ?? item.color) : item.color);
  const pathOf = (item: ChartSeriesView, d: string) =>
    d ? (
      <path
        key={item.key}
        data-slot={`${slot}-${ribbon ? "ribbon" : "line"}`}
        data-series={item.key}
        d={d}
        {...(ribbon
          ? { strokeWidth: 1 }
          : {
              // Without colours it is the width that tells a highlighted line from the others.
              strokeWidth: highlighted.length > 0 && !isFront(item) ? 2 : 3,
              strokeLinejoin: "round" as const,
              strokeDasharray: dashed ? item.dash || undefined : undefined,
            })}
        className={cn(
          "[vector-effect:non-scaling-stroke]",
          ribbon
            ? "fill-(--chart-color) stroke-card [fill-opacity:0.7] forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]"
            : "fill-none stroke-(--chart-color) forced-colors:stroke-[CanvasText]",
          item === front && "[fill-opacity:0.95]",
          faded(item),
        )}
        style={shade(item)}
      />
    ) : null;
  const canvas = (
    key: string,
    paths: ReactElement[] | (ReactElement | null)[],
    style?: CSSProperties | undefined,
  ) =>
    paths.some(Boolean) ? (
      <svg
        key={key}
        aria-hidden="true"
        data-slot={`${slot}-${key.split(" ")[0]}`}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
        style={style}
      >
        {paths}
      </svg>
    ) : null;

  // All that leave after the same row share one drawing, whose mask lets them fade. A gradient in the stroke itself is
  // stretched with the plot, and not by every browser in the same way.
  const fades = (list: typeof drawn, layer: string) =>
    rows.flatMap((_, i) =>
      (["leaves", "comes"] as const).map((way) => {
        const [from, to] = [xs[i] as number, xs[i + 1] as number];
        const mask = way === "leaves" ? fadeMask(from, to) : fadeMask(to, from);
        return canvas(
          `fades ${layer} ${way} ${i}`,
          list.map(({ item, [way]: stubs }) =>
            pathOf(item, stubs.find(({ at }) => at === i)?.d ?? ""),
          ),
          { maskImage: mask, WebkitMaskImage: mask },
        );
      }),
    );

  const steps = xs.flatMap((at, i) => (i > 0 ? [at - (xs[i - 1] as number)] : []));
  const step = steps.length > 0 ? Math.min(...steps) : 100;
  const size = showRank
    ? `max(0.375rem, min(1.375rem, ${round(92 / Math.max(1, count))}cqb, ${round(step * 0.85)}cqi))`
    : `max(0.25rem, min(0.5rem, ${round(step * 0.85)}cqi))`;
  const write = valueFormat(locale);
  const dots = (list: typeof drawn) =>
    list.flatMap(({ item, upper }) =>
      upper.map((y, i) => {
        const at = xs[i] as number;
        const row = rows[i] as number;
        if (y === null || at < -1e-6 || at > 100 + 1e-6) return null;
        // One that stands alone has no line, so it keeps its dot.
        const joined = (upper[i - 1] ?? null) !== null || (upper[i + 1] ?? null) !== null;
        if (rows.length > DOTTED && joined) return null;
        const color = shade(item);
        const hidden = reveal * 100 < at ? { visibility: "hidden" as const } : {};
        return (
          <span
            key={`${item.key} ${row}`}
            data-slot={`${slot}-dot`}
            data-series={item.key}
            className={cn(
              "absolute flex size-(--glowyx-bump-chart-dot) -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-(--chart-color) font-semibold tabular-nums leading-none [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
              isFront(item) && "forced-colors:border-[3px]",
              faded(item),
            )}
            style={{ ...color, ...hidden, left: `${round(at)}%`, top: `${round(y)}%` }}
          >
            {showRank ? (
              <span
                data-slot={`${slot}-rank`}
                // Too small a dot has no number, rather than half of one.
                className="text-[length:clamp(0px,(var(--glowyx-bump-chart-dot)-0.85rem)*9999,0.6875rem)]"
                style={{ color: shadeOf(color["--chart-color" as never], 0).text }}
                suppressHydrationWarning
              >
                {write.format(places[item.index]?.[row] ?? 0)}
              </span>
            ) : null}
          </span>
        );
      }),
    );
  /** Ribbons of a single row have no width, so they are columns. */
  const columns = (list: typeof drawn) =>
    list.map(({ item, upper, lower }) => {
      const [top, bottom] = [upper[0] ?? null, lower[0] ?? null];
      if (rows.length !== 1 || top === null || bottom === null) return null;
      return (
        <span
          key={item.key}
          data-slot={`${slot}-column`}
          data-series={item.key}
          className={cn(
            "absolute w-12 -translate-x-1/2 bg-(--chart-color) [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
            faded(item),
          )}
          style={{
            ...shade(item),
            left: `${round(xs[0] as number)}%`,
            top: `${round(top)}%`,
            height: `${round(bottom - top)}%`,
          }}
        />
      );
    });

  const revealed =
    reveal < 1 ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem -1rem)` } : undefined;
  const layer = (name: "back" | "front") => {
    const list = drawn.filter(({ item }) => isFront(item) === (name === "front"));
    const first = list[0];
    if (!first) return null;
    return (
      <div
        key={name}
        data-slot={`${slot}-${name}`}
        className="absolute inset-0"
        style={
          name === "front" && list.length === 1 ? { ...shade(first.item), ...glow } : undefined
        }
      >
        <div data-slot={`${slot}-paths`} className="absolute inset-0" style={revealed}>
          {fades(list, name)}
          {canvas(
            "lines",
            list.map(({ item, line }) => pathOf(item, line)),
          )}
        </div>
        {ribbon ? columns(list) : dots(list)}
      </div>
    );
  };

  return (
    <div
      data-slot={`${slot}-layers`}
      aria-hidden="true"
      className="absolute inset-0 [container-type:size]"
    >
      <div
        data-slot={`${slot}-sizes`}
        className="absolute inset-0"
        style={{ "--glowyx-bump-chart-dot": size } as CSSProperties}
      >
        {layer("back")}
        {layer("front")}
      </div>
    </div>
  );
}

/** The period one is on: a column behind the marks, for a line through the dots would cross out their numbers. */
function ActiveRow({ ribbon }: { ribbon: boolean }) {
  const { x } = useChartFrame("BumpChart");
  const { row } = useChartActive("BumpChart");
  const at = row === null ? Number.NaN : x(row);
  if (Number.isNaN(at)) return null;
  return (
    <span
      data-slot={`${slot}-active`}
      aria-hidden="true"
      className={cn(
        "absolute -inset-y-1 -translate-x-1/2 rounded-md bg-foreground/8 [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText] print:hidden",
        ribbon ? "w-1" : "w-7",
      )}
      style={{ left: `${round(at)}%` }}
    />
  );
}

/** Finds the line under a pointer, also between two periods, and brings it forward. */
function Pointing({
  pointedRef,
  bend,
}: {
  pointedRef: { current: string | null };
  bend: "level" | "linear";
}) {
  const frame = useChartFrame("BumpChart");
  const { cursor } = useChartActive("BumpChart");
  const latest = useRef(frame);
  useEffect(() => {
    latest.current = frame;
  });
  const { addPlotHandlers } = frame;
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      const { plotRef, x, series, setEmphasis } = latest.current;
      const box = plotRef.current
        ?.querySelector(`[data-slot="${slot}-marks"]`)
        ?.getBoundingClientRect();
      if (!box || !(box.width > 0)) return;
      const rows = drawnRows(latest.current);
      const shown = series.filter(({ hidden }) => !hidden);
      const found = nearestLine(
        {
          across: ((event.clientX - box.left) / box.width) * 100,
          down: event.clientY - box.top,
          height: box.height,
          reach: 24,
        },
        rows.map(x),
        edgesOf(latest.current, shown, rows),
        bend,
      );
      const nearest = found === null ? null : (shown[found]?.key ?? null);
      const lit = emphasised(latest.current)?.key ?? null;
      // The last move may not be drawn yet, so what is lit isn't enough to go by.
      if (nearest !== pointedRef.current || (nearest !== null && nearest !== lit)) {
        setEmphasis(nearest);
      }
      pointedRef.current = nearest;
    };
    const out = ({ pointerType, relatedTarget }: PointerEvent) => {
      const { plotRef, setEmphasis } = latest.current;
      // A finger is lifted before it clicks, and its line stays with the tooltip.
      if (pointerType !== "mouse" || pointedRef.current === null) return;
      if (relatedTarget instanceof Node && plotRef.current?.contains(relatedTarget)) return;
      // Right here, and not once it is drawn: the same move may go on to a name in the legend.
      pointedRef.current = null;
      setEmphasis(null);
    };
    return addPlotHandlers({ pointerdown: follow, pointermove: follow, pointerout: out });
  }, [addPlotHandlers, pointedRef, bend]);

  const { byPointer } = cursor;
  useEffect(() => {
    if (byPointer || pointedRef.current === null) return;
    pointedRef.current = null;
    latest.current.setEmphasis(null);
  }, [byPointer, pointedRef]);
  return null;
}

/** The names of those that have a place in the first or the last period in sight. */
function Names({ side, lines }: { side: "start" | "end"; lines: MarksProps["places"] }) {
  const { visible, series } = useChartFrame("BumpChart");
  const row = side === "end" ? visible[visible.length - 1] : visible[0];
  // A single period has its names once.
  if (row === undefined || (side === "start" && visible.length === 1)) return null;
  const label = (s: number) => series[s]?.label ?? "";
  return (
    <ChartEndLabels
      side={side}
      keys={series.flatMap(({ key, index }) =>
        (lines[index]?.[row] ?? null) === null ? [] : [key],
      )}
      labelText={(s) => (side === "end" ? `${SPACE}${label(s)}` : `${label(s)}${SPACE}`)}
    />
  );
}

/** A real button for the line one was on last: a slider has no press of its own on a touch screen. */
function PickAction({
  picked,
  onPick,
  words,
}: {
  picked: string | null;
  onPick: (key: string) => void;
  words: { choose: string; select: string; deselect: string };
}) {
  const frame = useChartFrame("BumpChart");
  const now = emphasised(frame)?.key ?? null;
  const [last, setLast] = useState<string | null>(null);
  if (now !== null && now !== last) setLast(now);
  const item = frame.series.find(({ key }) => key === (now ?? last ?? picked));
  const name = item?.label ?? "";
  return (
    <MarkAction
      slot={`${slot}-action`}
      text={item ? name : words.choose}
      actionLabel={
        item && fillTemplate(item.key === picked ? words.deselect : words.select, { name })
      }
      onAction={item && (() => onPick(item.key))}
    />
  );
}

const Chart = forwardRef<HTMLElement, ErasedProps>(function BumpChart(
  {
    data,
    index,
    series: given,
    values: kind = "value",
    order = "highest",
    variant = "line",
    top = 10,
    highlight = [],
    labels = "both",
    showRank = true,
    curve = "smooth",
    indexScale = "label",
    value,
    defaultValue,
    onValueChange,
    moreText = plainMore,
    placeText = plainPlace,
    legend = labels === "none" && given.length > 1,
    tooltip = true,
    grid = { lines: "none" },
    size = "md",
    format,
    locale: givenLocale,
    timeZone = "UTC",
    noValueLabel = "No data",
    text,
    className,
    style,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const picks = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (key: string) => setPicked(key === picked ? null : key);
  const pointedRef = useRef<string | null>(null);
  const ribbon = variant === "ribbon";
  const ranked = kind === "rank";
  const bend = curve === "smooth" ? "level" : "linear";

  // The rows by their names, and as they follow each other: "up 1" counts from the period before.
  const at = placeRows(data.map((row) => (row as Record<string, unknown>)[index]) as string[], {
    kind: indexScale as "label",
    mode: "point",
    timeZone,
  });
  const rows = data.map((row, i) => {
    const moment = at.values[i] ?? null;
    if (indexScale === "label" || moment === null) return labelOf(row, index);
    return indexScale === "time"
      ? formatTime(moment, at.rowUnit ?? "day", locale, timeZone)
      : valueFormat(locale, { maximumFractionDigits: 6 }).format(moment);
  });
  const inOrder = data
    .map((_, row) => row)
    .filter((row) => (at.values[row] ?? null) !== null)
    .sort((a, b) => (at.values[a] as number) - (at.values[b] as number));

  const values = given.map(({ key }) => data.map((row) => readValue(row, key)));
  const places = ranked
    ? values.map((list) => list.map((place) => (place !== null && place > 0 ? place : null)))
    : placesOf(values, order);
  const { lines, count } = linesOf(places, inOrder, top);
  const weights = ranked ? places.map((list) => list.map(() => 1)) : values;
  const ribbons = ribbon ? ribbonsOf(weights, lines, { least: leastRibbon[size], gap: 1.5 }) : [];

  // At a fifth of their colour, as while one is pointed at, the names couldn't be read for as long as one is picked.
  const chosen = picked ?? highlight;
  // A key that isn't there, or no longer, must not leave all lines grey.
  const highlighted = (typeof chosen === "string" ? [chosen] : chosen).filter((key) =>
    given.some((item) => item.key === key),
  );
  const colors = given.map(({ color }, s) => seriesStyle(s, color).color);
  const series = given.map(({ key, label, color }, s) => {
    const plain = highlighted.length > 0 ? !highlighted.includes(key) : s >= COLOURED && !color;
    return { key, label, color: plain ? grey : colors[s] };
  });
  const named = series
    .filter((_, s) => lines[s]?.some((line) => line !== null))
    .map(({ label }) => label);

  // Words.
  const numbers = valueFormat(locale);
  const formats = values.map((list) => exactFormat(list, locale, format));
  const valueText = (s: number, row: number) => {
    const own = values[s]?.[row] ?? null;
    return ranked || own === null ? undefined : formats[s]?.format(own);
  };
  /** Those with a place in a row, the first one first. */
  const standing = (row: number, shown: readonly number[]) =>
    shown
      .flatMap((s) => {
        const place = places[s]?.[row] ?? null;
        return place === null ? [] : [{ s, place, label: given[s]?.label ?? "" }];
      })
      .sort((a, b) => a.place - b.place || (lines[a.s]?.[row] ?? 0) - (lines[b.s]?.[row] ?? 0));
  const speak = (row: number, shown: readonly number[], followed: number | null) => {
    const name = rows[row] ?? "";
    if (followed !== null) {
      const place = places[followed]?.[row] ?? null;
      const before = places[followed]?.[inOrder[inOrder.indexOf(row) - 1] ?? -1] ?? null;
      const change = place === null || before === null ? null : before - place;
      const said = placeText(given[followed]?.label ?? "", place, change);
      const isPicked = picked !== null && given[followed]?.key === picked;
      return `${name}, ${said}${isPicked ? `, ${text?.selected ?? "selected"}` : ""}`;
    }
    const list = standing(row, shown);
    const first = list
      .slice(0, SPOKEN)
      .map(({ place, label }) => `${numbers.format(place)} ${label}`);
    if (list.length > SPOKEN) first.push(moreText(list.length - SPOKEN));
    return `${name}: ${first.join(", ") || noValueLabel}`;
  };

  const { place, chart } = heights[size];
  // The names, the periods below the plot and the button take their height from the chart.
  const height = (ribbon ? 0 : count * place + 2.25) + (picks ? 3 : 0) + (legend ? 1.75 : 0);
  const grows = height > chart || picks;
  const ends = [inOrder[0], inOrder.length > 1 ? inOrder[inOrder.length - 1] : undefined];

  return (
    <ChartFrame
      {...props}
      ref={ref}
      slot={slot}
      data={data}
      index={index as never}
      series={series as never}
      indexScale={indexScale}
      rowText={(row) => rows[row] ?? ""}
      values={places}
      // Upside down by the scale and not by the numbers: first place is on top.
      valueAxis={{ hidden: true, reverse: true }}
      min={ribbon ? 0 : 0.5}
      max={ribbon ? 100 : Math.max(1, count) + 0.5}
      spans={(shown) =>
        shown.map((s) =>
          data.map((_, row) => {
            const line = lines[s]?.[row] ?? null;
            const edges = ribbons[s]?.[row];
            if (edges) return { from: edges.top, to: (edges.top + edges.bottom) / 2 };
            return line === null ? null : { from: line, to: line };
          }),
        )
      }
      activeDots={false}
      guide="none"
      grid={grid}
      legend={legend}
      swatch={ribbon ? "cell" : labels === "none" ? "line" : "dot"}
      tooltip={tooltip && { max: Math.min(count, 10), ...(tooltip === true ? {} : tooltip) }}
      details={(row, shown) =>
        standing(row, shown).map(({ s, place: own, label }) => ({
          key: given[s]?.key ?? "",
          label,
          value: own,
          text: numbers.format(own),
          note: valueText(s, row),
          series: s,
        }))
      }
      table={{
        head: [props.indexLabel ?? index, ...given.map(({ label }) => label)],
        rows: rows.map((header, row) => ({
          header,
          cells: given.map((_, s) => {
            const own = places[s]?.[row] ?? null;
            const known = valueText(s, row);
            return own === null
              ? noValueLabel
              : `${numbers.format(own)}${known ? ` (${known})` : ""}`;
          }),
        })),
      }}
      summaryText={(shown) =>
        ends.flatMap((row) => (row === undefined ? [] : [`${speak(row, shown, null)}.`])).join(" ")
      }
      cursor={{
        series: true,
        textAt: speak,
        onPick: picks
          ? (_, s) => {
              const key = pointedRef.current ?? (s === null ? undefined : given[s]?.key);
              if (key !== undefined) pick(key);
            }
          : undefined,
      }}
      gutters={{
        start: labels === "both" && data.length > 1 ? named : undefined,
        end: labels === "none" ? undefined : named,
      }}
      size={size}
      locale={givenLocale}
      timeZone={timeZone}
      noValueLabel={noValueLabel}
      text={text}
      className={cn(
        // The dots at the edges stand half outside of the plot.
        !ribbon && (showRank ? "px-3" : "px-1"),
        grows && "h-(--glowyx-bump-chart-height)",
        className,
      )}
      style={
        {
          "--glowyx-bump-chart-height": `${Math.max(chart + (picks ? 3 : 0), height)}rem`,
          ...style,
        } as CSSProperties
      }
    >
      <ChartPlot>
        <ActiveRow ribbon={ribbon} />
        <Marks
          variant={variant}
          bend={bend}
          showRank={showRank}
          dashed={labels === "none"}
          places={places}
          colors={colors}
          highlighted={highlighted}
          count={count}
        />
        <Pointing pointedRef={pointedRef} bend={bend} />
      </ChartPlot>
      {labels === "both" ? <Names side="start" lines={lines} /> : null}
      {labels === "none" ? null : <Names side="end" lines={lines} />}
      {picks ? (
        <PickAction
          picked={picked}
          onPick={pick}
          words={{
            choose: "Point at a line to select it",
            select: "Select {name}",
            deselect: "Deselect {name}",
            ...text,
          }}
        />
      ) : null}
      {children}
    </ChartFrame>
  );
});

/** How places in a ranking change over time, with a line or a ribbon for each. */
export const BumpChart = Chart as unknown as <T extends object>(
  props: BumpChartProps<T> & RefAttributes<HTMLElement>,
) => ReactElement;
