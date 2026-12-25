import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gothic-a1",
  title: "Gothic A1",
  description: "A neutral Korean gothic in several weights, with an even Latin beside it.",
  category: "typography",
  keywords: ["korean font", "hangul", "neutral", "app"],
  font: {
    family: "Gothic A1",
    import: "Gothic_A1",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gothic-a1",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gothic+A1",
  },
  about: {
    class: "sans",
    scripts: ["Korean", "Cyrillic", "Greek", "Latin", "Vietnamese"],
    languages: ["ko"],
    latinKb: 15,
    sliced: true,
    suits: "apps, shops and news in Korean",
    goesWith: [
      {
        font: "font-nanum-myeongjo",
        for: "reading",
      },
      {
        font: "font-noto-sans-kr",
        for: "dense tables",
      },
    ],
    copyright: "(C) Copyright HanYang I&C Co.,Ltd. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gothica1/OFL.txt",
  },
} as const satisfies Item;
