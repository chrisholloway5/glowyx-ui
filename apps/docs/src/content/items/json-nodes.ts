import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "json-nodes",
  title: "JSON Nodes",
  description: "Reads JSON without losing a digit, and makes a value into the lines of a tree.",
  size: {
    limit: 2700,
    why: "JSON.parse rounds long numbers and drops keys that are there twice, so it has a reader of its own beside the lines and the search.",
  },
} as const satisfies Item;
