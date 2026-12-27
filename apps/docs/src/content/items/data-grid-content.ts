import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-content",
  title: "Data Grid Content",
  description: "What stands in a cell of a Data Grid, apart from how the cell is marked.",
} as const satisfies Item;
