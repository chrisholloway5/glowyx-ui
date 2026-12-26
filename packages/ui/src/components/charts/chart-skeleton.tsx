import { cn } from "cn";
import { forwardRef, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

export type ChartSkeletonShape = "line" | "bar" | "area" | "scatter" | "rows";

// As a chart's own. Those stand in a client file, and this one also works on the server.
const heights = {
  sm: "h-(--glowyx-chart-frame-height,--spacing(40))",
  md: "h-(--glowyx-chart-frame-height,--spacing(64))",
  lg: "h-(--glowyx-chart-frame-height,--spacing(96))",
};

/** Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */
const css = (
  <style {...{ href: "glowyx-chart-skeleton", precedence: "default" }}>
    {"@keyframes glowyx-chart-skeleton-shimmer{from{mask-position:100% 0}to{mask-position:0% 0}}"}
  </style>
);

export interface ChartSkeletonOwnProps {
  /** What the chart to come looks like. Default `"line"`. */
  shape?: ChartSkeletonShape | undefined;
  /** 10, 16 or 24rem high, as a chart's own `size`. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type ChartSkeletonProps = ChartSkeletonOwnProps & Omit<PartProps<"div">, "children">;

// In percent of the plot, and always the same: chance would give the server and the browser different ones.
const wave = "M0 74C9 70 14 46 25 48S38 66 49 58 61 24 73 30 89 26 100 10";
const bars = [46, 62, 38, 74, 57, 90, 68, 80];
const rows = [94, 76, 62, 47, 35, 22];
const dots = [
  [6, 78],
  [14, 60],
  [21, 70],
  [29, 48],
  [36, 62],
  [43, 40],
  [50, 54],
  [57, 30],
  [64, 46],
  [71, 24],
  [79, 38],
  [86, 14],
  [94, 26],
] as const;

/** A chart to come, in grey. It stands alone where there is no Chart Panel. Hidden from screen readers. */
export const ChartSkeleton = forwardRef<HTMLElement, ChartSkeletonProps>(function ChartSkeleton(
  { shape = "line", size = "md", ...props },
  ref,
) {
  const soft = "bg-foreground/8 forced-colors:border";
  let marks: ReactNode;
  if (shape === "bar") {
    marks = bars.map((height) => (
      <span
        key={height}
        data-slot="chart-skeleton-mark"
        className={cn("min-w-0 flex-1 rounded-t-sm", soft)}
        style={{ height: `${height}%` }}
      />
    ));
  } else if (shape === "rows") {
    marks = rows.map((width) => (
      <span
        key={width}
        data-slot="chart-skeleton-mark"
        className={cn("min-h-0 max-h-8 flex-1 rounded-sm", soft)}
        style={{ width: `${width}%` }}
      />
    ));
  } else if (shape === "scatter") {
    marks = dots.map(([left, top]) => (
      <span
        key={left}
        data-slot="chart-skeleton-mark"
        className={cn("absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full", soft)}
        style={{ left: `${left}%`, top: `${top}%` }}
      />
    ));
  } else {
    marks = (
      <svg
        aria-hidden="true"
        data-slot="chart-skeleton-mark"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full text-foreground/8"
      >
        {shape === "area" && (
          <path
            d={`${wave}V100H0Z`}
            fill="currentColor"
            data-slot="chart-skeleton-fill"
            className="forced-colors:hidden"
          />
        )}
        <path
          d={wave}
          fill="none"
          stroke="currentColor"
          strokeWidth={shape === "area" ? 2 : 5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }
  return usePart(
    "div",
    "chart-skeleton",
    cn(
      "relative w-full min-w-0 overflow-hidden",
      heights[size],
      shape !== "rows" && "border-foreground/8 border-b",
      "motion-safe:animate-[glowyx-chart-skeleton-shimmer_2.4s_ease-in-out_infinite] motion-safe:[mask:linear-gradient(90deg,#000_38%,rgb(0_0_0/0.4)_50%,#000_62%)_0_0/300%_100%]",
    ),
    {
      ...props,
      children: (
        <>
          {css}
          {/* Out of the flow, because a percentage needs a height that is settled, and a stretched one isn't. */}
          <div
            data-slot="chart-skeleton-marks"
            className={cn(
              "absolute inset-0",
              shape === "bar" && "flex items-end gap-[3%]",
              shape === "rows" && "flex flex-col justify-between gap-2",
            )}
          >
            {marks}
          </div>
        </>
      ),
    } as PartProps<"div">,
    ref,
    { "aria-hidden": true, "data-shape": shape },
  );
});
