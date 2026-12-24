import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hierarchy-data",
  title: "Hierarchy data",
  description: "Checks, sums and sorts tree data for the charts that draw hierarchies.",
  exports: ["HierarchyKeys", "HierarchyNode", "HierarchyRowNode", "fromRows"],
} as const satisfies Item;
