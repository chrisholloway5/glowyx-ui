import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "venn-plot",
  title: "Venn Plot",
  description: "The circles of a Venn diagram with their names and numbers.",
} as const satisfies Item;
