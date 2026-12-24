import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "mark-action",
  title: "Mark Action",
  description: "A line under a chart that names the mark and offers what a press on it does.",
} as const satisfies Item;
