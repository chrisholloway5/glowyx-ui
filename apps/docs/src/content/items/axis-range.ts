import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "axis-range",
  title: "Axis Range",
  description: "A low and a high grip on an axis that narrow what a chart shows.",
} as const satisfies Item;
