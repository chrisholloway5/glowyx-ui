import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-slate",
  title: "Slate",
  description: "Cool grey and steel blue for tools people keep open all day.",
  category: "themes",
  keywords: ["slate", "steel blue", "blue grey", "back office", "admin", "tables"],
} as const satisfies Item;
