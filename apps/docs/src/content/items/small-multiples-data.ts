import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "small-multiples-data",
  title: "Small Multiples Data",
  description: "Splits rows into groups on one axis, sorts them, and says how many fit into a row.",
} as const satisfies Item;
