import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "find-text",
  title: "Find Text",
  description: "Finds words in a text the way people expect: any case, accents or no accents.",
  exports: ["findText", "FindTextOptions", "TextRange"],
} as const satisfies Item;
