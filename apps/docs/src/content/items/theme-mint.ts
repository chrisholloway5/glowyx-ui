import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-mint",
  title: "Mint and Cocoa",
  description: "Cool mint beside dark chocolate.",
  category: "themes",
  keywords: ["mint", "chocolate", "cocoa", "brown", "ice cream", "bakery", "skincare"],
} as const satisfies Item;
