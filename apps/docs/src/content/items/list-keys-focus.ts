import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "list-keys-focus",
  title: "List Keys Focus",
  description: "Keeps one Tab stop in a list of rows and moves the focus between them.",
} as const satisfies Item;
