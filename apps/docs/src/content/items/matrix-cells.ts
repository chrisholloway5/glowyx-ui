import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "matrix-cells",
  title: "Matrix Cells",
  description: "The cells, held names and scrolling that heatmaps and matrices share.",
} as const satisfies Item;
