import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-chiron-sung-hk",
  title: "Chiron Sung HK",
  description: "A Chinese serif for Hong Kong, from extra light to black.",
  category: "typography",
  keywords: ["cantonese font", "hong kong", "traditional chinese", "songti"],
  font: {
    family: "Chiron Sung HK",
    import: "Chiron_Sung_HK",
    variable: "--font-chinese-traditional",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/chiron-sung-hk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chiron+Sung+HK",
  },
  about: {
    class: "serif",
    scripts: ["Traditional Chinese", "Cyrillic", "Greek", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 58,
    sliced: true,
    suits: "articles and books for Hong Kong",
    goesWith: [
      {
        font: "font-chiron-hei-hk",
        for: "the interface",
      },
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2025 The Chiron Sung HK Project Authors (https://github.com/chiron-fonts/chiron-sung-hk).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chironsunghk/OFL.txt",
  },
} as const satisfies Item;
