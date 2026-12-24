import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "number-scrub-target",
  title: "Number Scrub Target",
  description: "How a label that is dragged finds the number field it belongs to.",
} as const satisfies Item;
