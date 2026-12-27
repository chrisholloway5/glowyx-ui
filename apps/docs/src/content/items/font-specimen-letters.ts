import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "font-specimen-letters",
  title: "Font Specimen Letters",
  description: "Sentences and alphabets of many scripts, and a check whether a font has a letter.",
  size: {
    limit: 3_000,
    why: "It holds a sentence in fifteen languages, most of them in letters that take three bytes each.",
  },
} as const satisfies Item;
