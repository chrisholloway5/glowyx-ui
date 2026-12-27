import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "key-value-editor-pairs",
  title: "Key Value Editor Pairs",
  description:
    "Reads a pasted .env file or a block of headers, puts the pairs among others and finds names that are wrong.",
} as const satisfies Item;
