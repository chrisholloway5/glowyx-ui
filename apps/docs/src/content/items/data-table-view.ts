import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-table-view",
  title: "Data Table View",
  description:
    "What Data Table and Data Table Cards share: values as text, presses, ticks and notices.",
  exports: ["TableViewLabels"],
} as const satisfies Item;
