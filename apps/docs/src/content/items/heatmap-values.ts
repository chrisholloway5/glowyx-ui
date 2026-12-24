import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "heatmap-values",
  title: "Heatmap Values",
  description: "Reads the rows of a heatmap: its steps of colour, its texts and its sums.",
} as const satisfies Item;
