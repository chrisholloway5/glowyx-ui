import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-clinic",
  title: "Clinic",
  description: "White, aqua and round edges: clean, legible and unalarming.",
  category: "themes",
  keywords: ["clinic", "aqua", "healthcare", "pharmacy", "hospital", "insurance"],
} as const satisfies Item;
