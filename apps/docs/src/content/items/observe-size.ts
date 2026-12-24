import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "observe-size",
  title: "Observe Size",
  description: "Watches the size of any number of elements with a single observer.",
  exports: ["observeSize", "SizeEntry"],
} as const satisfies Item;
