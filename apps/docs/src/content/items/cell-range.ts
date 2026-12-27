import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "cell-range",
  title: "Cell Range",
  description: "The rectangle between any two cells of a grid.",
} as const satisfies Item;
