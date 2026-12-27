import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "theme-export",
  title: "Theme Export",
  description: "Writes and reads a theme as our CSS, shadcn variables or a token file.",
  exports: [
    "ParsedTheme",
    "ThemeCssOptions",
    "parseTheme",
    "themeToCss",
    "themeToHex",
    "themeToShadcn",
    "themeToTokens",
  ],
  size: {
    limit: 5_200,
    why: "Half of it reads what people paste: a stylesheet with its layers and nested blocks, two forms of JSON, and a check of every value, since the text may come from anybody. An app that only writes a theme leaves that out.",
  },
} as const satisfies Item;
