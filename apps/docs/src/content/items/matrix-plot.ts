import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "matrix-plot",
  title: "Matrix Plot",
  description: "Cells with a cursor, a tooltip and a button to pick one, for matrices of pairs.",
} as const satisfies Item;
