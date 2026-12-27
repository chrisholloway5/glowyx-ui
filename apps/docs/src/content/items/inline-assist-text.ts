import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "inline-assist-text",
  title: "Inline Assist Text",
  description: "Reads what is marked in a field, and writes there so that Undo knows it.",
} as const satisfies Item;
