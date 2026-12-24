import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-scales",
  title: "Chart Scales",
  description: "Turns values, dates and categories into places on an axis, with round ticks.",
  exports: ["ChartScale", "IndexScale", "IndexScaleKind", "ValueScaleKind"],
} as const satisfies Item;
