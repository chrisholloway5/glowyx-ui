import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-edit",
  title: "Data Grid Edit",
  description: "Writing in a cell of a Data Grid, from the first letter to the next cell.",
} as const satisfies Item;
