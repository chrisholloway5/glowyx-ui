import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "share-frame",
  title: "Share Frame",
  description: "How a Share Menu tells the Share Actions in it that they stand in a menu.",
} as const satisfies Item;
