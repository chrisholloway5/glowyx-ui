import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "masonry-plan",
  title: "Masonry plan",
  description: "Which column each card goes into, and the grid that has no holes then.",
} as const satisfies Item;
