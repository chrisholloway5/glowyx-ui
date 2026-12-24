import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hero-parts",
  title: "Hero Parts",
  description: "The frame, headline, text and actions every hero and page opening is made of.",
} as const satisfies Item;
