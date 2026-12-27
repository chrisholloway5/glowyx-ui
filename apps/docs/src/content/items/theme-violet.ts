import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-violet",
  title: "Violet",
  description: "Violet on a breath of lilac, with rose as its second light.",
  category: "themes",
  keywords: ["violet", "purple", "lilac", "creative tools", "community"],
} as const satisfies Item;
