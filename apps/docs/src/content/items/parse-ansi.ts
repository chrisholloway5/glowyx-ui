import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "parse-ansi",
  title: "Parse ANSI",
  description:
    "Reads the colour codes in a program's output and gives pieces of text with their look.",
  exports: [
    "AnsiColor",
    "AnsiColorName",
    "AnsiLook",
    "AnsiSpan",
    "AnsiState",
    "AnsiStyle",
    "ParsedAnsi",
    "ansiClasses",
    "ansiStyle",
    "parseAnsi",
  ],
  size: {
    limit: 3_200,
    why: "A third of it is the classes of the sixteen colours, which Tailwind only writes when they are spelled out. An app that draws the pieces in its own way leaves them out.",
  },
} as const satisfies Item;
