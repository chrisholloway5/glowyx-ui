import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bulk-result-words",
  title: "Bulk Result Words",
  description: "The English words of Bulk Result.",
} as const satisfies Item;
