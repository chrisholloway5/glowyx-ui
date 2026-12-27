import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "link-click",
  title: "Link click",
  description: "Which link a click follows in this tab, and where it leads.",
} as const satisfies Item;
