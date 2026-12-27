import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "usual-range-math",
  title: "Usual Range Math",
  description: "Each day of a year beside the same day of the years before it.",
  exports: ["usualRange", "UsualRangeDay", "UsualRangeOptions", "UsualRangePoint"],
} as const satisfies Item;
