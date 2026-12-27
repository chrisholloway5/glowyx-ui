import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rights-table-rules",
  title: "Rights Table Rules",
  description: "The words of Rights Table, what a choice switches on, and what has changed.",
  exports: ["RightsTableChange", "RightsTableLabels"],
} as const satisfies Item;
