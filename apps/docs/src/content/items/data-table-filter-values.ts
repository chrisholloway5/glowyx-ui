import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-table-filter-values",
  title: "Data Table Filter Values",
  description: "Turns ticks and the two ends of a range into a table's conditions, and back.",
} as const satisfies Item;
