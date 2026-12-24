import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "funnel-chart-steps",
  title: "Funnel Chart Steps",
  description: "How wide each step of a funnel is, and which shares and losses it writes.",
} as const satisfies Item;
