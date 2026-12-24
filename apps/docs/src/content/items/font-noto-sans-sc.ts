import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-sc",
  title: "Noto Sans SC",
  description: "A plain sans for interfaces in simplified Chinese.",
  category: "typography",
  keywords: ["simplified chinese font", "source han sans", "heiti", "cjk"],
  font: {
    family: "Noto Sans SC",
    import: "Noto_Sans_SC",
    variable: "--font-chinese-simplified",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang="zh"], [lang|="zh-Hans"], [lang|="zh-CN"], [lang|="zh-SG"], [lang="zh"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-Hans"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-CN"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-SG"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-sc",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+SC",
  },
  about: {
    class: "sans",
    scripts: ["Simplified Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh", "zh-Hans", "zh-CN", "zh-SG"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 24,
    sliced: true,
    suits: "interfaces in simplified Chinese",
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
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanssc/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
