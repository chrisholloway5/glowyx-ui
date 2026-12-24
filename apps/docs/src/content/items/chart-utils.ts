import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-utils",
  title: "Chart utils",
  description:
    "Scales, ticks, paths, shares and number formats the charts share, as plain functions.",
  exports: ["ChartSeries", "LabelKey", "NumericKey"],
} as const satisfies Item;
