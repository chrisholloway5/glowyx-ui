import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-heatmap-place",
  title: "Use Heatmap Place",
  description: "Where the active cell of a heatmap is in its plot, for the tooltip.",
} as const satisfies Item;
