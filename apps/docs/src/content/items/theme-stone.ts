import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-stone",
  title: "Stone",
  description: "Undyed greys with a warm cast; quiet company for photographs.",
  category: "themes",
  hueless: true,
  keywords: [
    "stone",
    "warm grey",
    "beige",
    "greige",
    "photography",
    "architecture",
    "interiors",
    "furniture shop",
  ],
} as const satisfies Item;
