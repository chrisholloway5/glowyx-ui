import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "font-list",
  title: "Font List",
  description:
    "The openly licensed fonts of this library as data: names, scripts, weights and uses.",
  exports: ["fontList", "fontPairings", "FontAxis", "FontEntry", "FontPairing"],
  size: {
    limit: 30_000,
    why: "It is a table of more than 500 fonts and 50 pairings. Only an app that lists fonts to choose from loads it.",
  },
} as const satisfies Item;
