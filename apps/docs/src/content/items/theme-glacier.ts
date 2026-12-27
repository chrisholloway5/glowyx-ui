import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-glacier",
  title: "Glacier",
  description: "Ice blue over petrol depths, with edges as sharp as cracks.",
  category: "themes",
  keywords: ["glacier", "ice", "petrol", "climate", "science", "winter sports", "sharp corners"],
} as const satisfies Item;
