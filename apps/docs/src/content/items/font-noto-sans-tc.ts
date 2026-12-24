import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-tc",
  title: "Noto Sans TC",
  description: "A plain sans for interfaces in traditional Chinese, in the forms used in Taiwan.",
  category: "typography",
  keywords: ["traditional chinese font", "taiwan", "source han sans", "cjk"],
  font: {
    family: "Noto Sans TC",
    import: "Noto_Sans_TC",
    variable: "--font-chinese-traditional",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-tc",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+TC",
  },
  about: {
    class: "sans",
    scripts: ["Traditional Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 25,
    sliced: true,
    suits: "interfaces in traditional Chinese",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-inter",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanstc/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
