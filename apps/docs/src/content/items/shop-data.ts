import type { Item } from "../item.ts";

// Without `exports`: the templates take the types and the goods from their own file, and they stay out
// of glowyx-ui.
export default {
  kind: "lib",
  id: "shop-data",
  title: "Shop Data",
  description: "The types and invented goods, orders and people that all shop templates share.",
  size: {
    limit: 11_500,
    why: "It is the words of forty-eight products, fifteen orders and twelve reviews. A template that is copied brings what it shows in a file of its own, and takes only the types from here, which weigh nothing.",
  },
} as const satisfies Item;
