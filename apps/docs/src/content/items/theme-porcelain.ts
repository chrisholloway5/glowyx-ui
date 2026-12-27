import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-porcelain",
  title: "Porcelain",
  description: "White glaze painted in a single cobalt.",
  category: "themes",
  keywords: [
    "porcelain",
    "cobalt",
    "delft",
    "blue and white",
    "tableware",
    "museum",
    "elegant shop",
  ],
} as const satisfies Item;
