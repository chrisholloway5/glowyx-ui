import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "editable-chart-values",
  title: "Editable Chart Values",
  description:
    "Changes one value of a list in whole steps and, if wanted, shares the difference among the others.",
} as const satisfies Item;
