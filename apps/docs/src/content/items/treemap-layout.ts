import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "treemap-layout",
  title: "Treemap layout",
  description: "Fits the values of a tree into a rectangle as boxes near to squares.",
} as const satisfies Item;
