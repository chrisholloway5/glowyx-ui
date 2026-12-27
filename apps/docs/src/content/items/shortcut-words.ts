import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "shortcut-words",
  title: "Shortcut Words",
  description: "The keys of a shortcut in words, for screen readers.",
} as const satisfies Item;
