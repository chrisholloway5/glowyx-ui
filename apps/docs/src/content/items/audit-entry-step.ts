import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "audit-entry-step",
  title: "Audit Entry Step",
  description: "The button or link of an Audit Entry to the entry before or after.",
} as const satisfies Item;
