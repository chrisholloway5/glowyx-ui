import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tidy-text",
  title: "Tidy Text",
  description: "Puts right quotes, dashes and no-break spaces into plain text, by language.",
  exports: ["noOrphan", "tidyQuotes", "tidyText", "TidyTextOptions"],
} as const satisfies Item;
