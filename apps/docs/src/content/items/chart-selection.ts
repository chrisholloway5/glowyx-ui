import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-selection",
  title: "Chart Selection",
  description:
    "Works out which rows lie in a box over a chart, and where its sides are in the units of the axes.",
} as const satisfies Item;
