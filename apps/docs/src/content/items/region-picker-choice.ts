import type { Item } from "../item.ts";

// Without `exports`: Region Picker hands on the types, and the rest is its own.
export default {
  kind: "lib",
  id: "region-picker-choice",
  title: "Region Picker Choice",
  description: "What can be read and paid with in a country, and what stays when it changes.",
} as const satisfies Item;
