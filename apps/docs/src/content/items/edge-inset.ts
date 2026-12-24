import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "edge-inset",
  title: "Edge inset",
  description: "The style that keeps a thing clear of the bars at an edge of the screen.",
  exports: ["edgeInsetStyle", "Edge"],
} as const satisfies Item;
