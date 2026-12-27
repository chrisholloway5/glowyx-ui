import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-desert",
  title: "Desert",
  description: "Sand underfoot, baked earth and one cool shadow.",
  category: "themes",
  keywords: ["desert", "sand", "earth colours", "brown", "travel", "ceramics", "architecture"],
} as const satisfies Item;
