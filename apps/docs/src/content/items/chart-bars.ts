import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-bars",
  title: "Chart Bars",
  description: "The bars inside a chart: grouped, stacked, floating, with labels that fit.",
  exports: ["ChartBarLabel", "ChartBarLabelProps", "ChartBarLabels", "ChartBars", "ChartBarsProps"],
  size: {
    limit: 2_600,
    why: "Bars beside each other, on one another and over one another, upright and level, each with labels that find their place by CSS.",
  },
} as const satisfies Item;
