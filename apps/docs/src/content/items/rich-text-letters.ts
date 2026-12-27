import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-letters",
  title: "Rich Text Letters",
  description:
    "The letters of a text in HTML or in Lexical's JSON, without a browser: what the rich text editor shows before its scripts have run.",
} as const satisfies Item;
