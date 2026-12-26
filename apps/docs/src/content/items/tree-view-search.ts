import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tree-view-search",
  title: "Tree View Search",
  description: "Finds the names in a tree, and leaves of it what they are in and what is in them.",
} as const satisfies Item;
