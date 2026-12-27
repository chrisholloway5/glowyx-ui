import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-columns",
  title: "Data Grid Columns",
  description: "Where the columns of a Data Grid stand, and which of them are in view.",
} as const satisfies Item;
