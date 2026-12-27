import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "selection-sums-work",
  title: "Selection Sums Work",
  description: "Works out the figures of Selection Sums, for many values piece by piece.",
  exports: ["SelectionSum"],
} as const satisfies Item;
