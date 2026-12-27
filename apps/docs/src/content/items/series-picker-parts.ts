import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "series-picker-parts",
  title: "Series Picker Parts",
  description: "The options of Series Picker, its chosen lines, and the row under its list.",
} as const satisfies Item;
