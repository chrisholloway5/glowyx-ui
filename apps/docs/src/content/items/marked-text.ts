import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "marked-text",
  title: "Marked Text",
  description: "The words that somebody has marked on a page, and where a bar for them goes.",
} as const satisfies Item;
