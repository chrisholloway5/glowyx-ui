import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-polar-lights",
  title: "Polar Lights",
  description: "Violet by day, and by night green curtains over a blue-black sky.",
  category: "themes",
  keywords: [
    "polar lights",
    "northern lights",
    "aurora",
    "green and violet",
    "astronomy",
    "travel",
  ],
} as const satisfies Item;
