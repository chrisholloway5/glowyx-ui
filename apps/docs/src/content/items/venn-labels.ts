import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "venn-labels",
  title: "Venn Labels",
  description: "Finds places for the names and numbers of circles that overlap.",
} as const satisfies Item;
