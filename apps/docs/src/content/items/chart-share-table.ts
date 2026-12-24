import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-share-table",
  title: "Chart Share Table",
  description: "The legend of a ring or a waffle: each part's name, value and share, to pick from.",
} as const satisfies Item;
