import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-articles",
  title: "Sample Articles",
  description: "Twelve invented articles with their authors and topics, for the blog templates.",
} as const satisfies Item;
