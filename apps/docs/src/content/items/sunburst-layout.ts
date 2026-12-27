import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sunburst-layout",
  title: "Sunburst layout",
  description: "Where the slices of a Sunburst Chart lie, and which names have room on them.",
} as const satisfies Item;
