import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "clip-while-moving",
  title: "clipWhileMoving",
  description: "Opens and closes a panel, and clips what is in it only while it moves.",
} as const satisfies Item;
