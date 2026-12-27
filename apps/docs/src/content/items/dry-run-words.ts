import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dry-run-words",
  title: "Dry Run Words",
  description: "The English words of Dry Run.",
} as const satisfies Item;
