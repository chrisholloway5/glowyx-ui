import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-points",
  title: "Chart Points",
  description: "The dots inside a chart, by place, size and shape, with their halo and names.",
  exports: [
    "ChartPoint",
    "ChartPointLabel",
    "ChartPointLabelProps",
    "ChartPoints",
    "ChartPointsProps",
  ],
} as const satisfies Item;
