import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "venn-circles",
  title: "Venn Circles",
  description: "Finds circles with true areas and overlaps, and the shapes between them.",
} as const satisfies Item;
