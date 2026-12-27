import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-espresso",
  title: "Espresso",
  description: "Roasted browns under a line of crema.",
  category: "themes",
  keywords: ["espresso", "coffee", "brown", "café", "roastery", "bookshop"],
} as const satisfies Item;
