import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-kr",
  title: "Noto Serif KR",
  description: "A Korean myeongjo for books, articles and quiet titles.",
  category: "typography",
  keywords: ["korean font", "myeongjo", "source han serif", "cjk"],
  font: {
    family: "Noto Serif KR",
    import: "Noto_Serif_KR",
    variable: "--font-korean",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-kr",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+KR",
  },
  about: {
    class: "serif",
    scripts: ["Korean", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["ko"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 35,
    sliced: true,
    suits: "articles and books in Korean",
    goesWith: [
      {
        font: "font-noto-sans-kr",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2012 Google Inc. All Rights Reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifkr/OFL.txt",
  },
} as const satisfies Item;
