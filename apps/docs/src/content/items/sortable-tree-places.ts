import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sortable-tree-places",
  title: "Sortable Tree Places",
  description: "Works out where a node of a tree may go from a pointer, a key or a menu.",
} as const satisfies Item;
