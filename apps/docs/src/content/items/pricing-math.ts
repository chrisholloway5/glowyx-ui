import type { Item } from "../item.ts";

// Without `exports`: the pricing templates take it from its own file. Names such as Plan and Tier are
// too plain for glowyx-ui.
export default {
  kind: "lib",
  id: "pricing-math",
  title: "Pricing Math",
  description: "The sums behind plans: periods, savings, seats and tiers, exact to the cent.",
} as const satisfies Item;
