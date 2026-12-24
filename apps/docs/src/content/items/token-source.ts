import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "token-source",
  title: "Token Source",
  description:
    "The names of every variable of the theme, and the pairs of colours that have to stand out.",
  exports: ["ThemePair", "TokenName", "themePairs", "tokenNames"],
} as const satisfies Item;
