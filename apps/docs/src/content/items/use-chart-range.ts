import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-chart-range",
  title: "useChartRange",
  description: "The stretch of the index axis a chart shows, shared by brush, zoom and buttons.",
  exports: ["ChartRange"],
} as const satisfies Item;
