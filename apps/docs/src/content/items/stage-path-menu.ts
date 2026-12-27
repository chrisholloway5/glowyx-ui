import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "stage-path-menu",
  title: "Stage Path Menu",
  description: "All stages of a Stage Path in a menu, for where there is little room.",
} as const satisfies Item;
