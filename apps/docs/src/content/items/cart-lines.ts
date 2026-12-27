import type { Item } from "../item.ts";

// Without `exports`: Cart hands on the type of an item, and the rest is its own.
export default {
  kind: "lib",
  id: "cart-lines",
  title: "Cart Lines",
  description: "What a cart shows and adds up, with what was taken out and what isn't saved yet.",
} as const satisfies Item;
