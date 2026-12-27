import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-poster",
  title: "Poster",
  description: "Flat primaries without a round corner: blue by day, yellow on black by night.",
  category: "themes",
  keywords: [
    "poster",
    "primary colours",
    "bauhaus",
    "bold",
    "festival",
    "student project",
    "square corners",
  ],
} as const satisfies Item;
