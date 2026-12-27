import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-citrus",
  title: "Citrus",
  description: "Lemon page, lime button, grapefruit on the side.",
  category: "themes",
  keywords: ["citrus", "lime", "lemon", "juice bar", "recipes", "fresh products"],
} as const satisfies Item;
