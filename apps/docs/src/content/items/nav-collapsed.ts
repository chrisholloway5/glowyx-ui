import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "nav-collapsed",
  title: "Nav Collapsed",
  description: "How a sidebar tells the lists of links inside it that it is folded to icons.",
} as const satisfies Item;
