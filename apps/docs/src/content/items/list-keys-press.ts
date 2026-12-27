import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "list-keys-press",
  title: "List Keys Press",
  description: "Says what a press asks of a list of rows, and lists those keys.",
} as const satisfies Item;
