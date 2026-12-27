import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-head",
  title: "Data Grid Head",
  description: "A header of a Data Grid: a press marks the column, and a small button sorts.",
} as const satisfies Item;
