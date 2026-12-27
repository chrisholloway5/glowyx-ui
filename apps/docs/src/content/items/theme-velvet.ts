import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-velvet",
  title: "Velvet",
  description: "Burgundy by day, and by night a thread of gold on it.",
  category: "themes",
  keywords: ["velvet", "burgundy", "wine red", "gold", "theatre", "hotel"],
} as const satisfies Item;
