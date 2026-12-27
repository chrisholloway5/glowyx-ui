import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-emerald",
  title: "Emerald",
  description: "A deep, trustworthy green with a clean white page.",
  category: "themes",
  keywords: ["emerald", "green", "money", "health", "sustainability", "banking"],
} as const satisfies Item;
