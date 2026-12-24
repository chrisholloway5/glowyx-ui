import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "color-math",
  title: "Color Math",
  description:
    "Reads, writes, converts, compares and names colours in hex, RGB, HSL, HSV and OKLCH.",
  exports: [
    "AnyColor",
    "Color",
    "ColorFormat",
    "ColorWord",
    "ColorWords",
    "HslColor",
    "OklchColor",
    "RgbColor",
    "colorName",
    "contrastRatio",
    "convertColor",
    "formatColor",
    "isInGamut",
    "parseColor",
  ],
  size: {
    limit: 4500,
    why: "CSS's 148 colour names take over 1 KB of it. An app that reads no colours from text leaves them out.",
  },
} as const satisfies Item;
