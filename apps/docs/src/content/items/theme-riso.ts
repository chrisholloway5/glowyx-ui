import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-riso",
  title: "Two Inks",
  description: "Pink and blue, as if a page were printed with two inks.",
  category: "themes",
  keywords: ["two inks", "risograph", "riso print", "pink and blue", "events", "zine", "music"],
} as const satisfies Item;
