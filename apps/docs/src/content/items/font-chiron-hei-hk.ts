import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-chiron-hei-hk",
  title: "Chiron Hei HK",
  description: "A Chinese sans for Hong Kong, with the shapes that people there expect.",
  category: "typography",
  keywords: ["cantonese font", "hong kong", "traditional chinese", "hei"],
  font: {
    family: "Chiron Hei HK",
    import: "Chiron_Hei_HK",
    variable: "--font-chinese-traditional",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/chiron-hei-hk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chiron+Hei+HK",
  },
  about: {
    class: "sans",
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
    latinKb: 33,
    sliced: true,
    suits: "sites and apps for Hong Kong",
    goesWith: [
      {
        font: "font-chiron-sung-hk",
        for: "reading",
      },
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2025 The Chiron Hei HK Project Authors (https://github.com/chiron-fonts/chiron-hei-hk).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chironheihk/OFL.txt",
  },
} as const satisfies Item;
