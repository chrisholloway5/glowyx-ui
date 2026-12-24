import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tidy-text",
  title: "Tidy Text",
  description: "Puts right quotes, dashes and no-break spaces into plain text, by language.",
  exports: ["noOrphan", "tidyQuotes", "tidyText", "TidyTextOptions"],
  size: {
    limit: 3200,
    why: "It holds the rules of 15 languages, and tells quotes from apostrophes and measures, also between tags.",
  },
} as const satisfies Item;
