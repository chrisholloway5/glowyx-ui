import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "token-source",
  title: "Token Source",
  description:
    "The names of every variable of the theme, and the pairs of colours that have to stand out.",
  exports: ["ThemePair", "TokenName", "themePairs", "tokenNames"],
  size: {
    limit: 3_500,
    why: "It is the list of every variable, and grows with them. Only what reads or writes themes imports it.",
  },
} as const satisfies Item;
