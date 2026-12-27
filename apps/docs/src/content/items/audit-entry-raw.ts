import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "audit-entry-raw",
  title: "Audit Entry Raw",
  description: "The raw record of an Audit Entry as text to copy.",
} as const satisfies Item;
