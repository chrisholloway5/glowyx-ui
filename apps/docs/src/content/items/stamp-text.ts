import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "stamp-text",
  title: "Stamp Text",
  description: "Reads a moment without falling over, and writes its day with the year if needed.",
} as const satisfies Item;
