import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-arcade",
  title: "Arcade",
  description: "Violet floor, yellow coins and not one round corner.",
  category: "themes",
  keywords: [
    "arcade",
    "violet and yellow",
    "8-bit",
    "retro games",
    "learning to code",
    "square corners",
  ],
} as const satisfies Item;
