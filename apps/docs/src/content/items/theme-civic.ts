import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-civic",
  title: "Civic",
  description: "For public services: square, plain and blue, with nothing to puzzle over.",
  category: "themes",
  keywords: [
    "civic",
    "government",
    "public services",
    "library",
    "school",
    "transport",
    "square corners",
  ],
} as const satisfies Item;
