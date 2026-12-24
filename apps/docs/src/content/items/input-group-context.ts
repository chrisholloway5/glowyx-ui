import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "input-group-context",
  title: "Input Group Context",
  description: "What an Input Group tells the parts in it: size, state and descriptions.",
} as const satisfies Item;
