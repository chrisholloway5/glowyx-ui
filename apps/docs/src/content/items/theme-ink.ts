import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-ink",
  title: "Ink",
  description: "Black on white and nothing else; colour is left to the content.",
  category: "themes",
  hueless: true,
  keywords: [
    "ink",
    "black and white",
    "monochrome",
    "minimal",
    "portfolios",
    "publishing",
    "developer tools",
  ],
} as const satisfies Item;
