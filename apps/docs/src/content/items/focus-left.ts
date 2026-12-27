import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "focus-left",
  title: "Focus Left",
  description: "Says when the focus has left a box for good, and not in the middle of a press.",
} as const satisfies Item;
