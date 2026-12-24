import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "font-list",
  title: "Font List",
  description:
    "The openly licensed fonts of this library as data: names, scripts, weights and uses.",
  exports: ["fontList", "fontPairings", "FontAxis", "FontEntry", "FontPairing"],
  size: {
    limit: 8000,
    why: "It is a table of 130 fonts and 20 pairings. Only an app that lists fonts to choose from loads it.",
  },
} as const satisfies Item;
