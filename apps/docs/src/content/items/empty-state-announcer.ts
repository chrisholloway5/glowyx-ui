import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "empty-state-announcer",
  title: "Empty State Announcer",
  description: "Reads the words of an Empty State to screen readers, once for each change.",
} as const satisfies Item;
