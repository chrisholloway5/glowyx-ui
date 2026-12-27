import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "record-steps",
  title: "Record Steps",
  description: "Finds the record before and after one of a table, over the ends of its pages.",
} as const satisfies Item;
