import type { Item } from "../item.ts";

// Without `exports`: the pricing templates take the parts from their own file, and they stay out of
// glowyx-ui.
export default {
  kind: "lib",
  id: "plan-parts",
  title: "Plan Parts",
  description: "The price, features, button and period switch every pricing section is made of.",
} as const satisfies Item;
