import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-skeleton",
  title: "Chart Skeleton",
  description: "A chart to come, in grey: a line, bars, an area, points or rows.",
  exports: ["ChartSkeleton", "ChartSkeletonOwnProps", "ChartSkeletonProps", "ChartSkeletonShape"],
} as const satisfies Item;
