import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "org-chart-lines",
  title: "Org Chart Lines",
  description: "Where the cards of an Org Chart stand, and the lines between them.",
} as const satisfies Item;
