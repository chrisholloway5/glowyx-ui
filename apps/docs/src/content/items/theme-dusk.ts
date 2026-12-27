import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-dusk",
  title: "Dusk",
  description: "The half hour after sunset: mauve by day, apricot by night.",
  category: "themes",
  keywords: ["dusk", "sunset", "mauve", "plum", "apricot", "travel", "podcasts"],
} as const satisfies Item;
