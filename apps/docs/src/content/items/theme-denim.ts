import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-denim",
  title: "Denim",
  description: "Washed indigo with orange stitching.",
  category: "themes",
  keywords: ["denim", "jeans", "indigo", "orange", "workwear", "maker shop", "casual brand"],
} as const satisfies Item;
