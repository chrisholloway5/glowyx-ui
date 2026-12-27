import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-blossom",
  title: "Blossom",
  description: "Pale petals on a brown branch, light as April.",
  category: "themes",
  keywords: ["blossom", "cherry blossom", "pink and brown", "stationery", "florist", "spring"],
} as const satisfies Item;
