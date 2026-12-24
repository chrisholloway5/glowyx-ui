import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-shares",
  title: "Chart Shares",
  description: "Which parts of a whole a chart draws, which merge into Other, and their colours.",
} as const satisfies Item;
