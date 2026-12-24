import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "contrast-check",
  title: "Contrast Check",
  description: "Measures a pair of colours, or a whole theme, by WCAG and by a second measure.",
  exports: [
    "CheckedTheme",
    "ContrastUse",
    "PairResult",
    "ThemePairResult",
    "checkPair",
    "checkTheme",
  ],
} as const satisfies Item;
