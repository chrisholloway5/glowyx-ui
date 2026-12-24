import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-marks",
  title: "Chart Marks",
  description: "Colours, dashes, fills and point shapes that tell series apart without colour.",
  exports: ["ChartTone"],
} as const satisfies Item;
