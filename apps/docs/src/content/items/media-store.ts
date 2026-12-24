import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "media-store",
  title: "Media Store",
  description: "One listener for each media query, however many components ask.",
} as const satisfies Item;
