import type { Item } from "../item.ts";

// Without `exports`: Locator Map hands on the types of a map, and the rest is its own.
export default {
  kind: "lib",
  id: "locator-map-places",
  title: "Locator Map Places",
  description: "Where pins stand on a map, which of them join, and on which side their names go.",
} as const satisfies Item;
