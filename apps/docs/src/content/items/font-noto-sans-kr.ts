import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-kr",
  title: "Noto Sans KR",
  description: "An even Korean gothic for apps, forms and labels.",
  category: "typography",
  keywords: ["korean font", "hangul", "source han sans", "cjk"],
  font: {
    family: "Noto Sans KR",
    import: "Noto_Sans_KR",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-kr",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+KR",
  },
  about: {
    class: "sans",
    scripts: ["Korean", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["ko"],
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
    suits: "interfaces and texts in Korean",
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
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanskr/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
