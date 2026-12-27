import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-blue",
  title: "Blue",
  description: "A clear, friendly blue on white that suits nearly any product.",
  category: "themes",
  keywords: ["blue", "azure", "business", "default blue", "safe choice", "no brand yet"],
} as const satisfies Item;
