import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gowun-batang",
  title: "Gowun Batang",
  description: "A Korean text serif after neat pencil writing, light on the page.",
  category: "typography",
  keywords: ["korean font", "hangul", "batang", "pencil", "letter"],
  font: {
    family: "Gowun Batang",
    import: "Gowun_Batang",
    variable: "--font-korean",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gowun-batang",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gowun+Batang",
  },
  about: {
    class: "serif",
    scripts: ["Korean", "Latin", "Vietnamese"],
    languages: ["ko"],
    latinKb: 16,
    sliced: true,
    suits: "letters, novels and quiet pages in Korean",
    goesWith: [
      {
        font: "font-gowun-dodum",
        for: "captions",
      },
      {
        font: "font-noto-sans-kr",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2021 The Gowun Batang Project Authors (https://github.com/yangheeryu/Gowun-Batang)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gowunbatang/OFL.txt",
  },
} as const satisfies Item;
