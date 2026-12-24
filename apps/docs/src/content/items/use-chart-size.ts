import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-chart-size",
  title: "useChartSize",
  description: "The plot's size in pixels, for the few charts that can't be drawn in percent.",
  exports: ["ChartSize", "useChartSize"],
} as const satisfies Item;
