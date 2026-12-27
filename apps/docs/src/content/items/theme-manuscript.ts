import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-manuscript",
  title: "Manuscript",
  description: "Cream paper, sepia ink and oxblood for long, slow reading.",
  category: "themes",
  keywords: ["manuscript", "sepia", "cream", "oxblood", "books", "reading", "long documentation"],
} as const satisfies Item;
