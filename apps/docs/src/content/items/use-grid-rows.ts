import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-grid-rows",
  title: "Use Grid Rows",
  description: "Rows to add, copy and delete in a Data Grid.",
  exports: ["GridRows", "GridRowsDeed", "GridRowsLabels", "UseGridRowsOptions", "useGridRows"],
} as const satisfies Item;
