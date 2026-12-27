import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-matcha",
  title: "Matcha",
  description: "Powdered green tea, rice paper and a lot of calm.",
  category: "themes",
  keywords: ["matcha", "tea", "olive green", "yoga", "minimal shop"],
} as const satisfies Item;
