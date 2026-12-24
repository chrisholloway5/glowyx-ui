import type { Item } from "../item.ts";

// Without `exports`: the order templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "order-states",
  title: "Order States",
  description:
    "What each state of an order, parcel, return or refund is called and what it allows.",
  size: {
    limit: 3000,
    why: "Half of it is words: the names of 26 states and 10 actions, and the 17 reasons why something can't be done.",
  },
} as const satisfies Item;
