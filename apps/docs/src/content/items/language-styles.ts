import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "language-styles",
  title: "Language Styles",
  description:
    "Line height, breaks, spacing and emphasis that suit each script, set by lang alone.",
  exports: ["needsLineRoom", "joinsLetters"],
} as const satisfies Item;
