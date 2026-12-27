import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-orange",
  title: "Orange",
  description: "Warm orange with near-black text: lively, never shouting.",
  category: "themes",
  keywords: ["orange", "warm", "food delivery", "energy", "young products"],
} as const satisfies Item;
