import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-summary",
  title: "Chart Summary",
  description: "Says in one or two sentences what a series does: start, end, highest, lowest.",
  exports: ["ChartSummaryText"],
} as const satisfies Item;
