import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "goes-back",
  title: "Goes back",
  description: "Knows the key with which Safari goes back a page from a chart's slider.",
} as const satisfies Item;
