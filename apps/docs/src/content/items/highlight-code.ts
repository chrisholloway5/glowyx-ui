import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "highlight-code",
  title: "Highlight Code",
  description:
    "Splits code into coloured pieces for ten common languages, on a server or in a browser.",
  exports: ["highlightCode", "codeTokenClasses", "CodeToken", "CodeTokenKind", "CodeLanguage"],
  size: {
    limit: 5500,
    why: "It holds the words and rules of ten languages, which embed each other. The packages that do the same start at several times that.",
  },
} as const satisfies Item;
