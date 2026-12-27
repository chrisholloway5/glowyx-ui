import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "dry-run-hold",
  title: "Dry Run Hold",
  description: "When Dry Run holds, and whether its number was typed.",
} as const satisfies Item;
