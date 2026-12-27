import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-look",
  title: "Data Grid Look",
  description: "What the cells and the header of a Data Grid have in common.",
} as const satisfies Item;
