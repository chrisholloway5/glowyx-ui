import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-shippori-mincho",
  title: "Shippori Mincho",
  description: "A mincho for novels, after the type of an old Tokyo foundry.",
  category: "typography",
  keywords: ["japanese font", "mincho", "novel", "tsukiji", "literature"],
  font: {
    family: "Shippori Mincho",
    import: "Shippori_Mincho",
    variable: "--font-japanese",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/shippori-mincho",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Shippori+Mincho",
  },
  about: {
    class: "serif",
    scripts: ["Japanese", "Latin"],
    languages: ["ja"],
    latinKb: 26,
    sliced: true,
    suits: "novels, poems and essays in Japanese",
    goesWith: [
      {
        font: "font-zen-kaku-gothic-new",
        for: "the interface",
      },
      {
        font: "font-cormorant-garamond",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2021 The Shippori Mincho Project Authors (https://github.com/fontdasu/ShipporiMincho)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/shipporimincho/OFL.txt",
  },
} as const satisfies Item;
