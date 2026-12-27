import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-zcool-qingke-huangyou",
  title: "ZCOOL QingKe HuangYou",
  description: "Narrow, tall Chinese letters with rounded corners, for tight headlines.",
  category: "typography",
  keywords: ["chinese font", "narrow", "headline", "poster", "one weight"],
  notes: [noBold],
  font: {
    family: "ZCOOL QingKe HuangYou",
    import: "ZCOOL_QingKe_HuangYou",
    variable: "--font-chinese-simplified",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zcool-qingke-huangyou",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/ZCOOL+QingKe+HuangYou",
  },
  about: {
    class: "display",
    scripts: ["Simplified Chinese", "Latin"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    latinKb: 11,
    sliced: true,
    suits: "sale banners, games and headlines in Chinese",
    goesWith: [
      {
        font: "font-noto-sans-sc",
        for: "text",
      },
      {
        font: "font-oswald",
        for: "Latin headlines",
      },
    ],
    copyright:
      "Copyright 2018 The ZCOOL QingKe HuangYou Project Authors (https://www.github.com/googlefonts/zcool-qingke-huangyou)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zcoolqingkehuangyou/OFL.txt",
  },
} as const satisfies Item;
