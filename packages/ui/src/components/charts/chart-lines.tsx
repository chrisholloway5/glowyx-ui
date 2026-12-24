"use client";

import { cn } from "cn";
import { type CSSProperties, useId } from "react";
import {
  type ChartFrameView,
  type ChartSeriesView,
  drawnRows,
  shownSeries,
  useChartFrame,
} from "../../hooks/chart-context.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { sampleLine, sampleLines } from "../../lib/chart-sampling.js";
import {
  type ChartCurve,
  curvePath,
  type Layer,
  layerPaths,
  layerPolygons,
} from "../../lib/chart-shapes.js";
import { colorOf, type Point, round } from "../../lib/chart-utils.js";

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
  strokeWidth = 2,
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
            strokeWidth={item.muted ? 1 : strokeWidth}
            strokeDasharray={item.muted ? undefined : item.dash || undefined}
            strokeLinecap={item.cap === "round" && !item.muted ? "round" : undefined}
            strokeLinejoin="round"
            className={cn(
              thinLine,
              item.muted ? "stroke-muted-foreground/60" : "stroke-(--chart-color)",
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
                "pointer-events-none absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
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

  // One row has no width, so it is a column.
  if (rows.length === 1) {
    return (
      <>
        {series.map((item, s) => {
          const from = values[s]?.[0] ?? null;
          const to = values[count + s]?.[0] ?? null;
          if (from === null || to === null || from === to) return null;
          return (
            <span
              key={item.key}
              data-slot={`${slot}-column`}
              data-series={item.key}
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute w-12 -translate-x-1/2 border-card border-t [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
                item.fill,
                faded(item),
              )}
              style={{
                ...colorOf(item.color),
                left: `${round(frame.x(rows[0] as number))}%`,
                top: `${round(to)}%`,
                height: `${round(from - to)}%`,
              }}
            />
          );
        })}
      </>
    );
  }

  const xs = rows.map((row) => frame.x(row));
  const lines = values.map((line) => xs.map((x, i) => ({ x, y: line[i] ?? null })));
  // All edges keep the same rows, or two layers would part between them.
  const kept = sampleLines(lines, MOST);
  const layers = series.map((_, s): Layer => {
    const [lower, upper] = [lines[s], lines[count + s]].map((line) =>
      kept.flatMap((i) => {
        const point = line?.[i];
        return point && point.y !== null ? [point as Point] : [];
      }),
    ) as [Point[], Point[]];
    return { lower, upper };
  });
  const paths = layerPaths(layers, curve);
  const polygons = fill === "pattern" ? layerPolygons(layers, curve) : null;

  return (
    <>
      {polygons
        ? series.map((item, s) => (
            <Pattern key={item.key} item={item} polygon={polygons[s] as string} reveal={reveal} />
          ))
        : null}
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
                d={paths[s]?.band}
                className={cn(
                  "fill-(--chart-color)",
                  fill === "soft" && "[fill-opacity:0.25]",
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
              d={paths[s]?.upper}
              strokeWidth={4}
              strokeLinejoin="round"
              className="fill-none stroke-card [vector-effect:non-scaling-stroke]"
            />
            <path
              data-slot={`${slot}-line`}
              data-series={item.key}
              d={paths[s]?.upper}
              strokeWidth={2}
              strokeLinejoin="round"
              // Between two fills a dash is noise. Without colours it is what tells the layers apart.
              className={cn(
                thinLine,
                "stroke-(--chart-color)",
                item.dash && "forced-colors:[stroke-dasharray:var(--chart-dash)]",
              )}
              style={{ ...colorOf(item.color), "--chart-dash": item.dash } as CSSProperties}
            />
          </g>
        ))}
      </svg>
    </>
  );
}
