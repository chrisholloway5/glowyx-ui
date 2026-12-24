import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-chart-motion",
  title: "useChartMotion",
  description: "Moves a chart from its old values to its new ones, or lets it draw itself in once.",
  exports: ["ChartAnimate"],
} as const satisfies Item;
