import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "partition-layout",
  title: "Partition layout",
  description: "Divides each level of a tree along a line or a circle.",
} as const satisfies Item;
