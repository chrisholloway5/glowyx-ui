import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-midnight",
  title: "Midnight",
  description: "Indigo by day, and by night a moon-yellow button on a dark sky.",
  category: "themes",
  keywords: ["midnight", "indigo", "moon", "yellow", "night", "sleep", "astronomy", "music"],
} as const satisfies Item;
