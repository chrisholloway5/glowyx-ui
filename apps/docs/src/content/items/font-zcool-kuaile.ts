import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-zcool-kuaile",
  title: "ZCOOL KuaiLe",
  description: "A tilting, playful Chinese display face drawn by a class of apprentices.",
  category: "typography",
  keywords: ["chinese font", "playful", "cartoon", "kids", "one weight"],
  notes: [noBold],
  font: {
    family: "ZCOOL KuaiLe",
    import: "ZCOOL_KuaiLe",
    variable: "--font-chinese-simplified",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zcool-kuaile",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/ZCOOL+KuaiLe",
  },
  about: {
    class: "display",
    scripts: ["Simplified Chinese", "Latin"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    latinKb: 5,
    sliced: true,
    suits: "children, snacks and cartoons in Chinese",
    goesWith: [
      {
        font: "font-noto-sans-sc",
        for: "text",
      },
      {
        font: "font-fredoka",
        for: "Latin headings",
      },
    ],
    copyright:
      "Copyright 2018 The ZCOOL KuaiLe Project Authors (https://github.com/googlefonts/zcool-kuaile)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zcoolkuaile/OFL.txt",
  },
} as const satisfies Item;
