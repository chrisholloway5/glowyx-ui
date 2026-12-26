import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tool-call-text",
  title: "Tool Call Text",
  description: "Writes any value as text to read, and names what JSON doesn't know.",
} as const satisfies Item;
