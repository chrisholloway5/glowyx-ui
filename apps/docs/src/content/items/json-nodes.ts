import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "json-nodes",
  title: "JSON Nodes",
  description: "Reads JSON without losing a digit, and makes a value into the lines of a tree.",
} as const satisfies Item;
