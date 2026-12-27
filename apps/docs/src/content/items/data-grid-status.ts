import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-status",
  title: "Data Grid Status",
  description: "The line below a Data Grid: how many rows there are and how many cells are marked.",
  exports: [
    "DataGridStatus",
    "DataGridStatusLabels",
    "DataGridStatusOwnProps",
    "DataGridStatusProps",
  ],
} as const satisfies Item;
