import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-labels",
  title: "Data Grid Labels",
  description: "The words of a Data Grid, in English.",
  exports: ["DataGridLabels"],
} as const satisfies Item;
