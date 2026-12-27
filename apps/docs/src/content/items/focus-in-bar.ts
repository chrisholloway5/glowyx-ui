import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "focus-in-bar",
  title: "Focus In Bar",
  description: "Gives the focus to a field in a bar that sticks, and leaves the page where it is.",
} as const satisfies Item;
