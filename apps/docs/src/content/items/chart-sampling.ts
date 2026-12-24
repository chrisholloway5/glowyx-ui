import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-sampling",
  title: "Chart Sampling",
  description: "Thins thousands of points to what the screen can show, keeping every peak.",
  exports: [
    "GroupByTimeOptions",
    "GroupMethod",
    "GroupUnit",
    "groupByTime",
    "SamplePoint",
    "sampleLine",
    "TimeGroup",
    "TimeKey",
  ],
} as const satisfies Item;
