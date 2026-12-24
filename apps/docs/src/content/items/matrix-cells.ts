import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "matrix-cells",
  title: "Matrix Cells",
  description: "The cells, held names and scrolling that heatmaps and matrices share.",
  size: {
    limit: 4_800,
    why: "It draws the cells, fits and holds the names of both sides and moves the cursor, once for every heatmap and matrix.",
  },
} as const satisfies Item;
