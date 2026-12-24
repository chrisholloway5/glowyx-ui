import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-tc",
  title: "Noto Serif TC",
  description: "A Mingti serif for books and articles in traditional Chinese.",
  category: "typography",
  keywords: ["traditional chinese font", "mingti", "source han serif", "cjk"],
  font: {
    family: "Noto Serif TC",
    import: "Noto_Serif_TC",
    variable: "--font-chinese-traditional",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-tc",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+TC",
  },
  about: {
    class: "serif",
    scripts: ["Traditional Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 32,
    sliced: true,
    suits: "articles and books in traditional Chinese",
    goesWith: [
      {
        font: "font-noto-sans-tc",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2012 Google Inc. All Rights Reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriftc/OFL.txt",
  },
} as const satisfies Item;
