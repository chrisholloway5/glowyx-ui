import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-sc",
  title: "Noto Serif SC",
  description: "A Songti serif for long reading in simplified Chinese.",
  category: "typography",
  keywords: ["simplified chinese font", "songti", "source han serif", "cjk"],
  font: {
    family: "Noto Serif SC",
    import: "Noto_Serif_SC",
    variable: "--font-chinese-simplified",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-sc",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+SC",
  },
  about: {
    class: "serif",
    scripts: ["Simplified Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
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
    suits: "articles and books in simplified Chinese",
    goesWith: [
      {
        font: "font-noto-sans-sc",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2012 Google Inc. All Rights Reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifsc/OFL.txt",
  },
} as const satisfies Item;
