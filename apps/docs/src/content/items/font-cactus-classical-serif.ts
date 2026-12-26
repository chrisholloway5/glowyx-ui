import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-cactus-classical-serif",
  title: "Cactus Classical Serif",
  description: "A Chinese serif that keeps the character shapes of old printed books.",
  category: "typography",
  keywords: ["traditional chinese", "inherited glyphs", "classics", "book", "one weight"],
  notes: [noBold],
  font: {
    family: "Cactus Classical Serif",
    import: "Cactus_Classical_Serif",
    variable: "--font-chinese-traditional",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/cactus-classical-serif",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cactus+Classical+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Traditional Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    latinKb: 15,
    sliced: true,
    suits: "classics, poetry and history in Chinese",
    goesWith: [
      {
        font: "font-noto-serif-tc",
        for: "bold lines",
      },
      {
        font: "font-eb-garamond",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2024 The Caactus Classical Serif Project Authors (https://github.com/MoonlitOwen/CactusSerif)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cactusclassicalserif/OFL.txt",
  },
} as const satisfies Item;
