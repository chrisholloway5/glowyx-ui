import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-brush-rows",
  title: "Chart Brush Rows",
  description: "The rows of Chart Brush, its own or those of the chart around it.",
} as const satisfies Item;
