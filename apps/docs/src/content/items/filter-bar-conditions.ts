import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "filter-bar-conditions",
  title: "Filter Bar Conditions",
  description:
    "Begins a condition of Filter Bar, gives it another operator or value, and says it in words.",
} as const satisfies Item;
