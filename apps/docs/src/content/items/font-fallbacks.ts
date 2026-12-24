import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "font-fallbacks",
  title: "Font Fallbacks",
  description:
    "Stand-in fonts of the same size as each web font, so the text doesn't jump when it loads.",
  exports: [
    "fontFallbackCss",
    "fontFallbacks",
    "FontFallback",
    "FontFallbackOptions",
    "FontMetrics",
    "LocalFont",
  ],
  size: {
    limit: 5500,
    why: "It holds the measures of 130 fonts, which no browser tells before a font is loaded.",
  },
} as const satisfies Item;
