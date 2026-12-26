import type { Item } from "../item.ts";

// Without `exports`: Nutrition Table hands on the types of its values, and the rest is its own.
export default {
  kind: "lib",
  id: "nutrition-table-values",
  title: "Nutrition Table Values",
  description: "Reads the values of a food, reckons a portion and rounds it as labels do.",
} as const satisfies Item;
