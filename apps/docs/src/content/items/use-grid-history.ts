import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-grid-history",
  title: "Use Grid History",
  description: "Undo and redo for a Data Grid, one step for each deed.",
  exports: ["GridHistory", "GridHistoryLabels", "UseGridHistoryOptions", "useGridHistory"],
} as const satisfies Item;
