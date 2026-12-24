import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-tooltip-lines",
  title: "Chart Tooltip Lines",
  description: "Puts a long value of a chart's tooltip below its name where both don't fit.",
} as const satisfies Item;
