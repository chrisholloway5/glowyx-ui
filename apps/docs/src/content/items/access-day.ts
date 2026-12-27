import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "access-day",
  title: "Access Day",
  description: "Writes the last day of a right, and says when it is over.",
} as const satisfies Item;
