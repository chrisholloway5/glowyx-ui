import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "multi-select-items",
  title: "Multi Select Items",
  description: "What stands in the list of a Multi Select, and in which order.",
} as const satisfies Item;
