import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "picker-parts",
  title: "Picker Parts",
  description: "What the field, the trigger and the popup of a picker know of each other.",
} as const satisfies Item;
