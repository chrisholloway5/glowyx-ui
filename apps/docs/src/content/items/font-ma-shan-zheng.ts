import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-ma-shan-zheng",
  title: "Ma Shan Zheng",
  description: "A heavy Chinese brush hand, as on the couplets beside a front door.",
  category: "typography",
  keywords: ["chinese font", "calligraphy", "brush", "new year", "one weight"],
  notes: [noBold],
  font: {
    family: "Ma Shan Zheng",
    import: "Ma_Shan_Zheng",
    variable: "--font-chinese-simplified",
    fallback: "cursive",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/ma-shan-zheng",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Ma+Shan+Zheng",
  },
  about: {
    class: "handwriting",
    scripts: ["Simplified Chinese", "Latin"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    latinKb: 13,
    sliced: true,
    suits: "New Year, restaurants and shop signs in Chinese",
    goesWith: [
      {
        font: "font-noto-serif-sc",
        for: "text",
      },
      {
        font: "font-long-cang",
        for: "second lines",
      },
    ],
    copyright:
      "Copyright 2018 The Ma Shan Zheng Project Authors (https://github.com/googlefonts/mashanzheng)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mashanzheng/OFL.txt",
  },
} as const satisfies Item;
