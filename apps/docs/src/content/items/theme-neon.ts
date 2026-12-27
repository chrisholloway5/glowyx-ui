import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-neon",
  title: "Neon",
  description: "Magenta and cyan tubes, brightest on black.",
  category: "themes",
  keywords: ["neon", "magenta", "cyan", "night life", "games", "cyberpunk"],
} as const satisfies Item;
