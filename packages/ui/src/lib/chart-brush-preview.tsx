/** The overview of Chart Brush: the lines or bars in small. */

import { previewLine } from "./chart-brush-math.js";
import { sampleLine } from "./chart-sampling.js";
import { colorOf, round } from "./chart-utils.js";

/** The most points that a preview draws of a line. */
const POINTS = 200;

/** The overview: the lines in small, the window and its two ends. */
export function ChartBrushPreview({
  lines,
  places,
  domain,
  preview,
}: {
  lines: readonly { key: string; color: string; values: readonly (number | null)[] }[];
  places: readonly number[];
  domain: readonly [number, number];
  preview: "line" | "bar" | "none";
}) {
  if (preview === "none" || places.length === 0) return null;
  const [lo, hi] = domain;
  const all = lines.flatMap((line) => line.values.filter((value) => value !== null));
  const low = all.reduce(
    (a, b) => Math.min(a, b),
    preview === "bar" ? 0 : Number.POSITIVE_INFINITY,
  );
  const high = all.reduce(
    (a, b) => Math.max(a, b),
    preview === "bar" ? 0 : Number.NEGATIVE_INFINITY,
  );
  const x = (at: number) => round(((at - lo) / (hi - lo || 1)) * 100);
  // A flat line stands in the middle, and nothing lies on the edge.
  const y = (value: number) => (high > low ? round(96 - ((value - low) / (high - low)) * 92) : 50);
  const step = places.reduce(
    (least, at, i) => (i ? Math.min(least, at - (places[i - 1] as number)) : least),
    hi - lo,
  );
  const wide = round((step / (hi - lo || 1)) * 100);
  return (
    <svg
      data-slot="chart-brush-preview"
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      {lines.map((line) => {
        const points = places.map((at, i) => ({ x: x(at), y: line.values[i] ?? null }));
        const kept = sampleLine(points, POINTS);
        const style = colorOf(line.color);
        return preview === "line" ? (
          <path
            key={line.key}
            data-slot="chart-brush-line"
            data-series={line.key}
            d={previewLine(
              kept.map((i) => {
                const value = points[i]?.y;
                return value === null || value === undefined
                  ? null
                  : [points[i]?.x as number, y(value)];
              }),
            )}
            style={style}
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            className="fill-none stroke-(--chart-color) stroke-[1.5] forced-colors:stroke-[CanvasText]"
          />
        ) : (
          <g key={line.key} data-slot="chart-brush-bars" data-series={line.key} style={style}>
            {kept.map((i) => {
              const value = points[i]?.y ?? null;
              if (value === null) return null;
              const share = wide / lines.length;
              return (
                <rect
                  key={i}
                  data-slot="chart-brush-bar"
                  x={round(
                    (points[i]?.x as number) - wide * 0.4 + share * 0.8 * lines.indexOf(line),
                  )}
                  width={round(share * 0.8)}
                  y={Math.min(y(value), y(0))}
                  height={round(Math.abs(y(value) - y(0)))}
                  className="fill-(--chart-color) forced-colors:fill-[CanvasText]"
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
