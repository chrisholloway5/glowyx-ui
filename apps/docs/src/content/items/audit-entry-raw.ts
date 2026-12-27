import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "audit-entry-raw",
  title: "Audit Entry Raw",
  description:
    "The raw record of an Audit Entry, to open and copy, with the values of hidden changes covered.",
} as const satisfies Item;
