import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-yusei-magic",
  title: "Yusei Magic",
  description: "Japanese in permanent marker, thick downwards and thin across.",
  category: "typography",
  keywords: ["japanese font", "marker", "handwriting", "shop sign", "one weight"],
  notes: [noBold],
  font: {
    family: "Yusei Magic",
    import: "Yusei_Magic",
    variable: "--font-japanese",
    fallback: "cursive",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/yusei-magic",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yusei+Magic",
  },
  about: {
    class: "handwriting",
    scripts: ["Japanese", "Latin"],
    languages: ["ja"],
    latinKb: 16,
    sliced: true,
    suits: "shop signs, prices and notices in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
      {
        font: "font-permanent-marker",
        for: "Latin words",
      },
    ],
    copyright:
      "Copyright 2020 The Yusei Magic Project Authors (https://github.com/tanukifont/YuseiMagic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yuseimagic/OFL.txt",
  },
} as const satisfies Item;
