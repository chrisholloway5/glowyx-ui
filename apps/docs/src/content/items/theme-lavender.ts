import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-lavender",
  title: "Lavender",
  description: "Greyed purple fields and sage; soft, dry and unhurried.",
  category: "themes",
  keywords: ["lavender", "greyed purple", "sage", "journalling", "meditation", "care"],
} as const satisfies Item;
