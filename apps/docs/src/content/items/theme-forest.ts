import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-forest",
  title: "Forest",
  description: "Fir green, bark and a patch of low sun.",
  category: "themes",
  keywords: ["forest", "green", "earth colours", "outdoor", "parks", "farms", "conservation"],
} as const satisfies Item;
