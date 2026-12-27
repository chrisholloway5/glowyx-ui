import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-newsprint",
  title: "Newsprint",
  description: "Paper, black ink and one red, set without a single round corner.",
  category: "themes",
  hueless: true,
  keywords: [
    "newsprint",
    "newspaper",
    "magazine",
    "essays",
    "archive",
    "black and red",
    "square corners",
  ],
} as const satisfies Item;
