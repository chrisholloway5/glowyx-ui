import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-long-cang",
  title: "Long Cang",
  description: "A quick, dry-brush Chinese hand by a living calligrapher.",
  category: "typography",
  keywords: ["chinese font", "calligraphy", "handwriting", "signature", "one weight"],
  notes: [noBold],
  font: {
    family: "Long Cang",
    import: "Long_Cang",
    variable: "--font-chinese-simplified",
    fallback: "cursive",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/long-cang",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Long+Cang",
  },
  about: {
    class: "handwriting",
    scripts: ["Simplified Chinese", "Latin"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    latinKb: 12,
    sliced: true,
    suits: "poems, signatures and tea in Chinese",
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
      "Copyright 2018 The Long Cang Project Authors (https://github.com/googlefonts/longcang)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/longcang/OFL.txt",
  },
} as const satisfies Item;
