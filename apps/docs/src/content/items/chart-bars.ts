import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-bars",
  title: "Chart Bars",
  description: "The bars inside a chart: grouped, stacked, floating, with labels that fit.",
  exports: ["ChartBarLabel", "ChartBarLabelProps", "ChartBarLabels", "ChartBars", "ChartBarsProps"],
} as const satisfies Item;
