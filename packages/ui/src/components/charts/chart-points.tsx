"use client";

import { cn } from "cn";
import { type CSSProperties, memo, useEffect, useRef, useState } from "react";
import { type ChartSeriesView, useChartFrame } from "../../hooks/chart-context.js";
import { pointShapes } from "../../lib/chart-marks.js";
import { colorOf, round } from "../../lib/chart-utils.js";

export interface ChartPoint {
  id: string;
  /** In percent of the plot, from the left and from the top. */
  x: number;
  y: number;
  /** Its diameter in pixels. Default that of `size`. */
  size?: number | undefined;
  /** The place of its series among all of the chart: colour and shape come from it. */
  series: number;
  /** Written beside it. */
  text?: string | undefined;
  /** The address of a picture that takes its place, at 20px or more. */
  image?: string | undefined;
}

export interface ChartPointsProps {
  /** In the order of drawing: large ones first, or they cover the small. */
  points: readonly ChartPoint[];
  /** 6, 8 or 12px, for points without a size of their own. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
  /** "soft" lets points behind it show through. Default "solid". */
  fill?: "solid" | "soft" | "ring" | undefined;
  /** The place in `points` of the one that stands out, with a halo. */
  active?: number | null | undefined;
  /** Lets points stand back. Keep the function the same between renders, or every point is drawn again. */
  dim?: ((index: number) => boolean) | undefined;
}

const sizes = { sm: 6, md: 8, lg: 12 } as const;

const place = ({ x, y }: { x: number; y: number }, size: number): CSSProperties => ({
  left: `${round(x)}%`,
  top: `${round(y)}%`,
  width: size,
  height: size,
});
const centred = "pointer-events-none absolute -translate-x-1/2 -translate-y-1/2";

/** A round picture with the series' colour as its ring. The plain point stays when it doesn't load. */
function Picture({ slot, src }: { slot: string; src: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // One that failed before React was there told nobody.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another address is another try
  useEffect(() => {
    const image = ref.current;
    setFailed(Boolean(image?.complete && image.naturalWidth === 0 && image.currentSrc));
  }, [src]);
  return (
    <img
      ref={ref}
      src={src}
      alt=""
      data-slot={`${slot}-dot-image`}
      className={cn("size-full rounded-full object-cover", failed && "invisible")}
      onError={() => setFailed(true)}
    />
  );
}

const Dot = memo(function Dot({
  slot,
  point,
  size,
  fill,
  color,
  shape,
  back,
}: {
  slot: string;
  point: ChartPoint;
  size: number;
  fill: "solid" | "soft" | "ring";
  color: string;
  shape: ChartSeriesView["shape"];
  back: boolean;
}) {
  const { image, x, y } = point;
  if (x < -1e-6 || x > 100 + 1e-6 || Number.isNaN(x) || Number.isNaN(y)) return null;
  const own = {
    "data-slot": `${slot}-dot`,
    "data-id": point.id,
    "data-dimmed": back ? "" : undefined,
  };
  if (image || shape === "circle") {
    const diameter = image ? Math.max(20, size) : size;
    return (
      <span
        {...own}
        className={cn(
          centred,
          "rounded-full [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]",
          image && "border-2 border-(--chart-color) p-px",
          fill === "solid" && "bg-(--chart-color) ring-1 ring-card forced-colors:bg-[CanvasText]",
          fill === "soft" &&
            "border border-(--chart-color) bg-[color-mix(in_oklch,var(--chart-color)_45%,transparent)]",
          fill === "ring" && "border-2 border-(--chart-color) bg-card",
          back && "opacity-30",
        )}
        style={{ ...colorOf(color), ...place(point, diameter) }}
      >
        {image ? <Picture slot={slot} src={image} /> : null}
      </span>
    );
  }
  return (
    <svg
      {...own}
      aria-hidden="true"
      viewBox="0 0 10 10"
      className={cn(
        centred,
        "overflow-visible stroke-(--chart-color) forced-colors:stroke-[CanvasText]",
        fill === "solid" && "fill-(--chart-color) stroke-card forced-colors:fill-[CanvasText]",
        fill === "soft" && "fill-(--chart-color) [fill-opacity:0.45] forced-colors:fill-none",
        fill === "ring" && "fill-card",
        back && "opacity-30",
      )}
      style={{ ...colorOf(color), ...place(point, size) }}
    >
      <path d={pointShapes[shape]} strokeWidth={fill === "ring" ? 2 : 1} />
    </svg>
  );
});

/** All points, one element for each. It stays as it is while only the halo moves. */
const Dots = memo(function Dots({
  slot,
  points,
  size,
  fill,
  series,
  dim,
}: Required<Pick<ChartPointsProps, "points" | "fill">> & {
  slot: string;
  size: number;
  fill: "solid" | "soft" | "ring";
  series: readonly ChartSeriesView[];
  dim: ChartPointsProps["dim"];
}) {
  return points.map((point, i) => {
    const item = series[point.series];
    if (!item || item.hidden) return null;
    return (
      <Dot
        key={point.id}
        slot={slot}
        point={point}
        size={point.size ?? size}
        fill={fill}
        color={item.color}
        shape={item.shape}
        back={item.dimmed || Boolean(dim?.(i))}
      />
    );
  });
});

/**
 * Points at the places the chart worked out. Each is one element, and round in a plot of any shape. For rows and values
 * of a frame take `points` of ChartLines; this is for dots that the chart puts somewhere itself.
 */
export function ChartPoints({
  points,
  size = "md",
  fill = "solid",
  active = null,
  dim,
}: ChartPointsProps) {
  const { slot, series } = useChartFrame("ChartPoints");
  const diameter = sizes[size];
  const point = active === null ? undefined : points[active];
  const item = point && series[point.series];
  return (
    <div data-slot={`${slot}-dots`} aria-hidden="true" className="absolute inset-0">
      <Dots slot={slot} points={points} size={diameter} fill={fill} series={series} dim={dim} />
      {point && item && !item.hidden ? (
        <span
          data-slot={`${slot}-halo`}
          className={cn(
            centred,
            "rounded-full ring-2 ring-(--chart-color) shadow-[0_0_0_8px_color-mix(in_oklch,var(--chart-color)_20%,transparent)] [print-color-adjust:exact] forced-colors:outline-2 forced-colors:outline-[CanvasText] print:hidden",
          )}
          style={{ ...colorOf(item.color), ...place(point, (point.size ?? diameter) + 4) }}
        />
      ) : null}
      {points.map((labelled) =>
        labelled.text && !series[labelled.series]?.hidden ? (
          <ChartPointLabel
            key={labelled.id}
            x={labelled.x}
            y={labelled.y}
            clear={(labelled.size ?? diameter) / 2 + 4}
            text={labelled.text}
          />
        ) : null,
      )}
    </div>
  );
}

export interface ChartPointLabelProps {
  /** The place of its point in percent of the plot. */
  x: number;
  y: number;
  /** Pixels between the point's middle and the text. Default 8. */
  clear?: number | undefined;
  text: string;
  /** Where `placeLabels` has found room for it. Default "right", and "left" near the plot's right edge. */
  side?: "right" | "left" | "top" | "bottom" | undefined;
}

/** A name beside a point. */
export function ChartPointLabel({ x, y, clear = 8, text, side }: ChartPointLabelProps) {
  const { slot } = useChartFrame("ChartPointLabel");
  const at = side ?? (x > 75 ? "left" : "right");
  const translate = {
    right: `${clear}px -50%`,
    left: `calc(-100% - ${clear}px) -50%`,
    top: `-50% calc(-100% - ${clear}px)`,
    bottom: `-50% ${clear}px`,
  }[at];
  return (
    <span
      data-slot={`${slot}-dot-label`}
      data-side={at}
      dir="auto"
      aria-hidden="true"
      className="pointer-events-none absolute max-w-[40cqi] truncate text-foreground [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card)]"
      style={{ left: `${round(x)}%`, top: `${round(y)}%`, translate }}
    >
      {text}
    </span>
  );
}
