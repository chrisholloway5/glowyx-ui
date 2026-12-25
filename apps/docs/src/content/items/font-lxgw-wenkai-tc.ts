import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lxgw-wenkai-tc",
  title: "LXGW WenKai TC",
  description: "A gentle, brush-like kai face for poems and learning in traditional Chinese.",
  category: "typography",
  keywords: ["traditional chinese font", "kaiti", "handwritten", "education", "cjk"],
  font: {
    family: "LXGW WenKai TC",
    import: "LXGW_WenKai_TC",
    variable: "--font-chinese-traditional",
    fallback: "cursive",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/lxgw-wenkai-tc",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/LXGW+WenKai+TC",
  },
  about: {
    class: "handwriting",
    scripts: ["Traditional Chinese", "Cyrillic", "Greek", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    latinKb: 18,
    sliced: true,
    suits: "textbooks, letters and quiet long texts",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2024 The LXGW WenKai Project Authors (https://github.com/lxgw/LxgwWenkaiTC)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lxgwwenkaitc/OFL.txt",
  },
} as const satisfies Item;
