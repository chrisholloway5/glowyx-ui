import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tabbable",
  title: "Tabbable",
  description:
    "Finds the elements inside another that Tab can reach, in the order it reaches them.",
  exports: ["tabbableIn", "isFocusable"],
} as const satisfies Item;
