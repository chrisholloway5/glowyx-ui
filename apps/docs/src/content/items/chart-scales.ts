import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-scales",
  title: "Chart Scales",
  description: "Turns values, dates and categories into places on an axis, with round ticks.",
  exports: ["ChartScale", "IndexScale", "IndexScaleKind", "ValueScaleKind"],
  size: {
    limit: 2_900,
    why: "Every chart with axes takes its places from it: labels, times, numbers, bins, powers and rows of uneven height.",
  },
} as const satisfies Item;
