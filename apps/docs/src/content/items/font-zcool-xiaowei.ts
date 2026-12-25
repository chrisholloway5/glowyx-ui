import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-zcool-xiaowei",
  title: "ZCOOL XiaoWei",
  description: "A slender Chinese display serif, a designer's present to a daughter.",
  category: "typography",
  keywords: ["chinese font", "display", "songti", "slender", "one weight"],
  notes: [noBold],
  font: {
    family: "ZCOOL XiaoWei",
    import: "ZCOOL_XiaoWei",
    variable: "--font-chinese-simplified",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zcool-xiaowei",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/ZCOOL+XiaoWei",
  },
  about: {
    class: "serif",
    scripts: ["Simplified Chinese", "Latin"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    latinKb: 14,
    sliced: true,
    suits: "book covers, tea and quiet titles in Chinese",
    goesWith: [
      {
        font: "font-noto-serif-sc",
        for: "text",
      },
      {
        font: "font-noto-sans-sc",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2018 The ZCOOL XiaoWei Project Authors (https://github.com/googlefonts/zcool-xiaowei/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zcoolxiaowei/OFL.txt",
  },
} as const satisfies Item;
