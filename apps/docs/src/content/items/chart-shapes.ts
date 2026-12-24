import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-shapes",
  title: "Chart Shapes",
  description: "Stacks values and builds the lines, steps, bands and areas that charts draw.",
  exports: ["ChartCurve"],
} as const satisfies Item;
