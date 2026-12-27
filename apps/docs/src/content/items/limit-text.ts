import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "limit-text",
  title: "Limit Text",
  description: "Writes a number so that it never reads as a limit that it hasn't reached.",
} as const satisfies Item;
