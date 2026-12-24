import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tree-layout",
  title: "Tree layout",
  description: "Places the nodes of a tree without overlaps, tidy and compact.",
} as const satisfies Item;
