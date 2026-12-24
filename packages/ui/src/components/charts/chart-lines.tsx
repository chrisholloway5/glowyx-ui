"use client";

import { cn } from "cn";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import {
  type ChartAxisSide,
  type ChartFrameView,
  type ChartSeriesView,
  drawnRows,
  shownSeries,
  useChartActive,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { spreadLabels } from "../../lib/chart-layout.js";
import { sampleLine, sampleLines } from "../../lib/chart-sampling.js";
import {
  type ChartCurve,
  curvePath,
  type Layer,
  layerPaths,
  layerPolygons,
} from "../../lib/chart-shapes.js";
import { colorOf, type Point, round } from "../../lib/chart-utils.js";

// Physical sides: left-full right-full left-0.5 right-0.5 pl-3 pr-3 text-left text-right ml-(--chart-gutter-end) mr-(--chart-gutter). A plot runs from left to right on every page, and the names stand at the ends of its lines.

/** Most points of one line: more can't be seen in a plot, and take a phone long to draw. */
const MOST = 500;

const svg = "pointer-events-none absolute inset-0 size-full overflow-visible";
const thinLine = "fill-none [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]";
/** A series that the reader isn't pointing at in the legend. */
const faded = (series: ChartSeriesView) =>
  cn(
    "transition-opacity duration-150 motion-reduce:transition-none",
    series.dimmed && "opacity-20",
  );

/** Cuts off what the entrance hasn't come to yet. It leaves room for strokes and dots at the edges. */
const revealed = (reveal: number): CSSProperties | undefined =>
  reveal < 1 ? { clipPath: `inset(-1rem ${round((1 - reveal) * 100)}% -1rem -1rem)` } : undefined;

interface Placed {
  row: number;
  x: number;
  y: number | null;
}

/** The pieces between gaps. Joined, a line has one. */
function runsOf(points: readonly Placed[], join: boolean): (Placed & Point)[][] {
  const runs: (Placed & Point)[][] = [];
  let open: (Placed & Point)[] | null = null;
  for (const point of points) {
    if (point.y === null || Number.isNaN(point.x) || Number.isNaN(point.y)) {
      if (!join) open = null;
      continue;
    }
    if (!open) {
      open = [];
      runs.push(open);
    }
    open.push(point as Placed & Point);
  }
  return runs;
}

/** Where each series ends on each row, in percent and on its way to a new place. */
function useLevels(frame: ChartFrameView, series: readonly ChartSeriesView[]) {
  const rows = drawnRows(frame);
  const places = series.map(({ index, axis }) =>
    rows.map((row) => {
      const span = frame.spanAt(index, row);
      return span && frame.y(span.to, axis);
    }),
  );
  const { values, reveal } = useChartMotion(places, {
    ref: frame.plotRef,
    series: series.map(({ key }) => key),
    keys: rows.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const lines = values.map((line) => {
    const points = rows.map((row, i): Placed => ({ row, x: frame.x(row), y: line[i] ?? null }));
    return sampleLine(points, MOST).map((i) => points[i] as Placed);
  });
  return { lines, reveal };
}

export interface ChartLinesProps {
  /** The keys of the series to draw, the front one last. Default all that show. */
  keys?: readonly string[] | undefined;
  /** Default "linear". */
  curve?: ChartCurve | undefined;
  /** Whether a missing value breaks its line, or the line goes straight on to the next value. Default "break". */
  gaps?: "break" | "join" | undefined;
  /** A dot on every value, or on the last one. A value alone between two gaps always has one. Default "none". */
  points?: "none" | "all" | "last" | undefined;
  /** In pixels. Default 2. */
  strokeWidth?: number | undefined;
}

/** A line for each series, in its colour and dash. For charts whose values go up. */
export function ChartLines({
  keys,
  curve = "linear",
  gaps = "break",
  points = "none",
  strokeWidth,
}: ChartLinesProps) {
  const frame = useChartFrame("ChartLines");
  const series = shownSeries(frame, keys, "ChartLines");
  const { lines, reveal } = useLevels(frame, series);
  const { slot } = frame;
  const drawn = series.map((item, s) => ({ item, runs: runsOf(lines[s] ?? [], gaps === "join") }));
  const style = revealed(reveal);

  return (
    <>
      <svg
        aria-hidden="true"
        data-slot={`${slot}-lines`}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={svg}
        style={style}
      >
        {drawn.map(({ item, runs }) => (
          <path
            key={item.key}
            data-slot={`${slot}-line`}
            data-series={item.key}
            d={runs
              .filter((run) => run.length > 1)
              .map((run) => curvePath(run, curve))
              .join("")}
            strokeWidth={item.muted ? 1 : (strokeWidth ?? 2)}
            strokeDasharray={item.muted ? undefined : item.dash || undefined}
            strokeLinecap={item.cap === "round" && !item.muted ? "round" : undefined}
            strokeLinejoin="round"
            className={cn(
              thinLine,
              item.muted ? "stroke-muted-foreground/60" : "stroke-(--chart-color)",
              !item.muted &&
                strokeWidth === undefined &&
                "[:where(&)]:[stroke-width:var(--glowyx-chart-line-width,revert-layer)]",
              faded(item),
            )}
            style={colorOf(item.color)}
          />
        ))}
      </svg>
      {drawn.flatMap(({ item, runs }) => {
        const last = runs[runs.length - 1];
        const dots =
          points === "all"
            ? runs.flat()
            : [
                ...runs.flatMap((run) => (run.length === 1 ? run : [])),
                ...(points === "last" && last && last.length > 1 ? [last[last.length - 1]] : []),
              ];
        return dots.map((point) =>
          point && point.x >= -1e-6 && point.x <= 100 + 1e-6 ? (
            <span
              key={`${item.key} ${point.row}`}
              data-slot={`${slot}-point`}
              data-series={item.key}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute size-(--glowyx-chart-dot-size,--spacing(1.5)) -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
                item.muted && "bg-muted-foreground/60",
                faded(item),
              )}
              style={{
                ...colorOf(item.color),
                left: `${round(point.x)}%`,
                top: `${round(point.y)}%`,
                ...(reveal * 100 < point.x ? { visibility: "hidden" } : {}),
              }}
            />
          ) : null,
        );
      })}
    </>
  );
}

export interface ChartAreasProps {
  /** The keys of the series to draw, the front one last. Default all that show. */
  keys?: readonly string[] | undefined;
  /** Default "linear". */
  curve?: ChartCurve | undefined;
  /** A tint, the full colour, or the pattern of the series. Default "soft". */
  fill?: "soft" | "solid" | "pattern" | undefined;
  /**
   * From the baseline up to the value; or, for a frame with `spans`, each layer from the one below to the next, with the
   * lines between them, which then need no ChartLines. Default "zero".
   */
  base?: "zero" | "stack" | undefined;
}

/** The areas under lines, or the layers of a stack. For charts whose values go up. */
export function ChartAreas(props: ChartAreasProps) {
  return props.base === "stack" ? <Layers {...props} /> : <Fills {...props} />;
}

/** A box as large as the plot with a CSS fill, cut to shape: a pattern in a stretched drawing is stretched with it. */
function Pattern({
  item,
  polygon,
  reveal,
}: {
  item: ChartSeriesView;
  polygon: string;
  reveal: number;
}) {
  const { slot } = useChartFrame("ChartAreas");
  return (
    <span
      data-slot={`${slot}-area-box`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={revealed(reveal)}
    >
      <span
        data-slot={`${slot}-area`}
        data-series={item.key}
        className={cn("absolute inset-0 [print-color-adjust:exact]", item.areaFill, faded(item))}
        style={{ ...colorOf(item.color), clipPath: polygon }}
      />
    </span>
  );
}

function Fills({ keys, curve = "linear", fill = "soft" }: ChartAreasProps) {
  const frame = useChartFrame("ChartAreas");
  const series = shownSeries(frame, keys, "ChartAreas");
  const { lines, reveal } = useLevels(frame, series);
  const id = useId();
  const { slot } = frame;
  const drawn = series.map((item, s) => {
    const base = frame.y(frame.base(item.axis), item.axis);
    const layers = runsOf(lines[s] ?? [], false)
      .filter((run) => run.length > 1)
      .map(
        (upper): Layer => ({
          upper,
          lower: [upper[0], upper[upper.length - 1]].map((end) => ({
            x: (end as Point).x,
            y: base,
          })),
        }),
      );
    return { item, layers };
  });

  if (fill === "pattern") {
    return (
      <>
        {drawn.map(({ item, layers }) =>
          layerPolygons(layers, curve).map((polygon, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: pieces between gaps are positions
            <Pattern key={`${item.key} ${i}`} item={item} polygon={polygon} reveal={reveal} />
          )),
        )}
      </>
    );
  }
  return (
    <svg
      aria-hidden="true"
      data-slot={`${slot}-areas`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={svg}
      style={revealed(reveal)}
    >
      {drawn.map(({ item }, s) =>
        fill === "soft" ? (
          <linearGradient key={item.key} id={`${id}-${s}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: item.color, stopOpacity: 0.24 }} />
            <stop offset="1" style={{ stopColor: item.color, stopOpacity: 0 }} />
          </linearGradient>
        ) : null,
      )}
      {drawn.map(({ item, layers }, s) => (
        <path
          key={item.key}
          data-slot={`${slot}-area`}
          data-series={item.key}
          d={layerPaths(layers, curve)
            .map(({ band }) => band)
            .join("")}
          fill={fill === "soft" ? `url(#${id}-${s})` : undefined}
          className={cn(fill === "solid" && "fill-(--chart-color)", faded(item))}
          style={colorOf(item.color)}
        />
      ))}
    </svg>
  );
}

function Layers({ keys, curve = "linear", fill = "soft" }: ChartAreasProps) {
  const frame = useChartFrame("ChartAreas");
  const series = shownSeries(frame, keys, "ChartAreas");
  const rows = drawnRows(frame);
  const edge = (end: "from" | "to") =>
    series.map(({ index, axis }) =>
      rows.map((row) => {
        const span = frame.spanAt(index, row);
        return span && frame.y(span[end], axis);
      }),
    );
  // Both edges move in one go, or a layer would part from the next on its way.
  const { values, reveal } = useChartMotion([...edge("from"), ...edge("to")], {
    ref: frame.plotRef,
    series: ["from", "to"].flatMap((end) => series.map(({ key }) => `${end} ${key}`)),
    keys: rows.map((row) => frame.ids[row] as string),
    animate: frame.animate,
  });
  const { slot } = frame;
  const count = series.length;

  const xs = rows.map((row) => frame.x(row));
  const lines = values.map((line) => xs.map((x, i) => ({ x, y: line[i] ?? null })));
  // All edges keep the same rows, or two layers would part between them.
  const kept = new Set(sampleLines(lines, MOST));
  // A row without any value ends all layers. Where only some lack one, the others go on.
  const has = rows.map((_, i) => lines.some((line) => line[i]?.y != null));
  const runs: number[][] = [];
  rows.forEach((_, i) => {
    if (!has[i]) return;
    const open = i > 0 && has[i - 1] ? runs[runs.length - 1] : undefined;
    if (open) open.push(i);
    else runs.push([i]);
  });
  const alone = runs.flatMap((run) => (run.length === 1 ? run : []));
  const pieces = runs
    .filter((run) => run.length > 1)
    .map((run) => {
      const [first, last] = [run[0], run[run.length - 1]];
      const drawn = run.filter((i) => kept.has(i) || i === first || i === last);
      return series.map((_, s): Layer => {
        const [lower, upper] = [lines[s], lines[count + s]].map((line) =>
          drawn.flatMap((i) => {
            const point = line?.[i];
            return point && point.y !== null ? [point as Point] : [];
          }),
        ) as [Point[], Point[]];
        return { lower, upper };
      });
    });
  const paths = pieces.map((layers) => layerPaths(layers, curve));
  const polygons = fill === "pattern" ? pieces.map((layers) => layerPolygons(layers, curve)) : null;
  const pathOf = (s: number, part: "band" | "upper") =>
    paths.map((piece) => piece[s]?.[part] ?? "").join("");

  return (
    <>
      {/* One row has no width, so it is a column: a broad one by itself, and a narrow one between two gaps. */}
      {alone.flatMap((i) =>
        series.map((item, s) => {
          const from = lines[s]?.[i]?.y ?? null;
          const to = lines[count + s]?.[i]?.y ?? null;
          const x = xs[i] as number;
          const inSight = x >= -1e-6 && x <= 100 + 1e-6;
          if (from === null || to === null || from === to || !inSight) return null;
          return (
            <span
              key={`${item.key} ${i}`}
              data-slot={`${slot}-column`}
              data-series={item.key}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute -translate-x-1/2 border-t [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
                rows.length === 1 ? "w-12" : "w-1.5",
                columnFills[fill] ?? item.fill,
                faded(item),
              )}
              style={{
                ...colorOf(item.color),
                left: `${round(x)}%`,
                top: `${round(to)}%`,
                height: `${round(from - to)}%`,
                ...(reveal * 100 < x ? { visibility: "hidden" } : {}),
              }}
            />
          );
        }),
      )}
      {polygons?.flatMap((piece, p) =>
        series.map((item, s) => (
          <Pattern
            // biome-ignore lint/suspicious/noArrayIndexKey: pieces between gaps are positions
            key={`${item.key} ${p}`}
            item={item}
            polygon={piece[s] as string}
            reveal={reveal}
          />
        )),
      )}
      <svg
        aria-hidden="true"
        data-slot={`${slot}-areas`}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className={svg}
        style={revealed(reveal)}
      >
        {polygons
          ? null
          : series.map((item, s) => (
              <path
                key={item.key}
                data-slot={`${slot}-area`}
                data-series={item.key}
                d={pathOf(s, "band")}
                className={cn(
                  "fill-(--chart-color)",
                  fill === "soft" && "[fill-opacity:var(--glowyx-chart-area-strength,0.25)]",
                  faded(item),
                )}
                style={colorOf(item.color)}
              />
            ))}
        {/* After all fills, or the next layer would cover half of the line. */}
        {series.map((item, s) => (
          <g key={item.key} data-slot={`${slot}-edge`} className={faded(item)}>
            <path
              data-slot={`${slot}-seam`}
              d={pathOf(s, "upper")}
              strokeWidth={4}
              strokeLinejoin="round"
              className="fill-none stroke-card [vector-effect:non-scaling-stroke]"
            />
            <path
              data-slot={`${slot}-line`}
              data-series={item.key}
              d={pathOf(s, "upper")}
              strokeWidth={2}
              strokeLinejoin="round"
              // Between two fills a dash is noise. Without colours it is what tells the layers apart.
              className={cn(
                thinLine,
                "stroke-(--chart-color)",
                item.dash && "forced-colors:[stroke-dasharray:var(--chart-dash)]",
              )}
              style={
                { ...colorOf(item.color), "--chart-dash": item.dash || undefined } as CSSProperties
              }
            />
          </g>
        ))}
      </svg>
    </>
  );
}

/** The look of a column in place of an area, but for the patterns, which are those of bars. */
const columnFills: Partial<Record<NonNullable<ChartAreasProps["fill"]>, string>> = {
  soft: "border-(--chart-color) bg-[color-mix(in_oklab,var(--chart-color)_25%,transparent)]",
  solid: "border-card bg-(--chart-color)",
};

export interface ChartPathProps {
  /** The way of the line, in percent of the plot: from the left and from the top. `null` breaks it. */
  points?: readonly (Point | null)[] | undefined;
  /** Or a finished path in a plot of 100 by 100. */
  d?: string | undefined;
  /** For `points`. Default "linear". */
  curve?: ChartCurve | undefined;
  /** Fills down to a level in percent from the top, or up to another edge with a point for each of `points`. */
  area?: number | readonly (Point | null)[] | undefined;
  /** The key of its series, whose colour and dash it takes, with which it fades and goes. */
  series?: string | undefined;
  /** Any CSS colour. Default that of its series, or the text's grey. */
  color?: string | undefined;
  /** An SVG dash array. Default that of its series. */
  dash?: string | undefined;
  /** In pixels, and 0 for an area without a line. Default 2. */
  strokeWidth?: number | undefined;
}

const samePlace = (level: number, points: readonly Point[]): Point[] =>
  points.map(({ x }) => ({ x, y: level }));

/**
 * A line of your own through a plot: a density over a histogram, a forecast, a limit that bends. It draws itself in with
 * the chart and fades with its series. `useChartFrame` says where it goes: `x(row)`, `indexScale.at(number)` and
 * `y(value)`.
 */
export function ChartPath({
  points = [],
  d,
  curve = "linear",
  area,
  series: key,
  color,
  dash,
  strokeWidth = 2,
}: ChartPathProps) {
  const frame = useChartFrame("ChartPath");
  // For the entrance. A line of one's own has no rows by whose names it could glide.
  const { reveal } = useChartMotion([], {
    ref: frame.plotRef,
    series: [],
    keys: [],
    animate: frame.animate,
  });
  const [item] = key === undefined ? [] : shownSeries(frame, [key], "ChartPath");
  if (key !== undefined && !item) return null;
  const { slot } = frame;

  const runs: number[][] = [];
  points.forEach((point, i) => {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const open = runs[runs.length - 1];
    if (open && open[open.length - 1] === i - 1) open.push(i);
    else runs.push([i]);
  });
  const lines = runs.filter((run) => run.length > 1);
  const at = (list: readonly (Point | null)[], run: readonly number[]) =>
    run.flatMap((i) => list[i] ?? []);
  const line = d ?? lines.map((run) => curvePath(at(points, run), curve)).join("");
  const band =
    area === undefined || d !== undefined
      ? ""
      : lines
          .map((run) => {
            const upper = at(points, run);
            const lower = typeof area === "number" ? samePlace(area, upper) : at(area, run);
            return layerPaths([{ upper, lower }], curve)[0]?.band ?? "";
          })
          .join("");
  const paint = color ?? item?.color;
  const dashed = dash ?? item?.dash;

  return (
    <svg
      aria-hidden="true"
      data-slot={`${slot}-paths`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn(svg, item && faded(item))}
      style={{ ...(paint ? colorOf(paint) : {}), ...revealed(reveal) }}
    >
      {band ? (
        <path
          data-slot={`${slot}-path-area`}
          data-series={key}
          d={band}
          className={cn(
            "[fill-opacity:0.2] forced-colors:fill-none",
            paint ? "fill-(--chart-color)" : "fill-muted-foreground",
          )}
        />
      ) : null}
      {strokeWidth > 0 ? (
        <path
          data-slot={`${slot}-path`}
          data-series={key}
          d={line}
          strokeWidth={strokeWidth}
          strokeDasharray={dashed || undefined}
          strokeLinejoin="round"
          className={cn(thinLine, paint ? "stroke-(--chart-color)" : "stroke-muted-foreground")}
        />
      ) : null}
    </svg>
  );
}

/** About how high the plot is, until a browser has measured it. */
const nominal = { sm: 112, md: 200, lg: 320 } as const;
/** The height of one name in pixels, and how far it may move before a line has to lead back to its mark. */
const NAME = 16;
const MOVED = 4;

export interface ChartEndLabelsProps {
  /** The keys of the series to name. Default all that show. */
  keys?: readonly string[] | undefined;
  /** At the last value of each line, or at the first. Default "end". */
  side?: ChartAxisSide | undefined;
  /** What stands there. Default the name of the series. `row` is the one with the value. */
  labelText?: ((series: number, row: number) => string) | undefined;
}

/**
 * The names of lines beside the plot, each at the height where its line ends, in place of a legend. None covers the next:
 * those that have to move get a hairline back to their line, and where there is no height for all, the largest values stay.
 * It stands after ChartPlot, and the chart makes room for it with `gutters`. For vertical charts, and in a horizontal one
 * only at the end.
 */
export function ChartEndLabels({ keys, side = "end", labelText }: ChartEndLabelsProps) {
  const frame = useChartFrame("ChartEndLabels");
  const { series: meant } = useChartActive("ChartEndLabels");
  const { slot, size, visible, detailRank } = frame;
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setMeasured(box.clientHeight));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const height = measured || nominal[size];
  const end = side === "end";
  const rows = end ? [...visible].reverse() : visible;

  let named = shownSeries(frame, keys, "ChartEndLabels").flatMap((item) => {
    const row = rows.find((at) => frame.spanAt(item.index, at) !== null);
    const span = row === undefined ? null : frame.spanAt(item.index, row);
    if (row === undefined || !span) return [];
    const place = frame.y(span.to, item.axis);
    if (!(place >= -1e-6 && place <= 100 + 1e-6)) return [];
    const text = labelText?.(item.index, row) ?? item.label;
    return [{ item, place, text, value: span.to }];
  });
  // At a quarter less than their height the names still don't touch.
  const most = Math.max(1, Math.floor(height / (NAME * 0.875)) + 1);
  if (named.length > most) {
    const weight = ({ item, value }: (typeof named)[number]) =>
      meant === item.index ? Number.POSITIVE_INFINITY : detailRank === "smallest" ? -value : value;
    const kept = new Set([...named].sort((a, b) => weight(b) - weight(a)).slice(0, most));
    named = named.filter((one) => kept.has(one));
  }
  const wishes = named.map(({ place }) => (place / 100) * height);
  const tops = spreadLabels(wishes, NAME, height);

  return (
    <div
      ref={ref}
      data-slot={`${slot}-end-labels`}
      data-side={side}
      // The table and the slider name every series.
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative mt-2 mb-(--chart-foot) min-h-0 [grid-area:plot]",
        // With names at both ends these have no room in a narrow chart.
        !end && "invisible @md:visible",
      )}
    >
      {named.map(({ item, place, text }, i) => {
        const [wish, top] = [wishes[i] as number, tops[i] as number];
        const at = (top / height) * 100;
        return (
          <span
            key={item.key}
            data-slot={`${slot}-end-label`}
            data-series={item.key}
            // Its side goes by the plot, which isn't mirrored, and only the words in it by the page.
            dir="ltr"
            className={cn(
              "absolute flex h-4 -translate-y-1/2 items-center text-foreground",
              end
                ? "left-full ml-(--chart-gutter-end) w-(--chart-names-end) pl-3 text-left"
                : "right-full mr-(--chart-gutter) w-(--chart-names-start) justify-end pr-3 text-right",
              faded(item),
            )}
            style={{ ...colorOf(item.color), top: `${round(at)}%` }}
          >
            {Math.abs(top - wish) > MOVED ? (
              <svg
                aria-hidden="true"
                data-slot={`${slot}-end-label-lead`}
                viewBox="0 0 10 100"
                preserveAspectRatio="none"
                className={cn("absolute w-2 overflow-visible", end ? "left-0.5" : "right-0.5")}
                // From the end of the line to the middle of the name.
                style={{ height: Math.abs(top - wish), [top > wish ? "bottom" : "top"]: "50%" }}
              >
                <path
                  data-slot={`${slot}-end-label-line`}
                  d={top > wish === end ? "M0 0L10 100" : "M0 100L10 0"}
                  className="fill-none stroke-(--chart-color) [vector-effect:non-scaling-stroke] forced-colors:stroke-[CanvasText]"
                />
              </svg>
            ) : null}
            <span
              data-slot={`${slot}-end-label-text`}
              data-place={round(place)}
              className={cn("min-w-0 truncate", meant === item.index && "font-medium")}
            >
              <bdi>{text}</bdi>
            </span>
          </span>
        );
      })}
    </div>
  );
}
