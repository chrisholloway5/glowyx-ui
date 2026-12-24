import type { LibItem } from "../item.ts";

export default {
  id: "waterfall-steps",
  title: "Waterfall Steps",
  kind: "lib",
  description: "Where each step of a waterfall begins and ends, and which totals don't add up.",
} as const satisfies LibItem;
