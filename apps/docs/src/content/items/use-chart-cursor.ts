import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-chart-cursor",
  title: "useChartCursor",
  description: "One tab stop that walks a chart's points, shared by pointer, finger and keyboard.",
} as const satisfies Item;
