import type { Item } from "../item.ts";

// Without `exports`: the pricing templates take the parts from their own file, and they stay out of
// glowyx-ui.
export default {
  kind: "lib",
  id: "plan-parts",
  title: "Plan Parts",
  description: "The price, features, button and period switch every pricing section is made of.",
  size: {
    limit: 2900,
    why: "It is the period with its switch, the price in words, the list and the link, which a plan's card needs together.",
  },
} as const satisfies Item;
