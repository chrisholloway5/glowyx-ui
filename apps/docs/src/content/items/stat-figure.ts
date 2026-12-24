import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "stat-figure",
  title: "Stat Figure",
  description: "The number of a Stat, which gets smaller and then shorter where it doesn't fit.",
} as const satisfies Item;
