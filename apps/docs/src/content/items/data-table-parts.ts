import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-table-parts",
  title: "Data Table Parts",
  description:
    "What the parts around a data table share: where its selected rows are, and its box.",
} as const satisfies Item;
