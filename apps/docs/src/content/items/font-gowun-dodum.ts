import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gowun-dodum",
  title: "Gowun Dodum",
  description: "A gentle Korean sans with a trace of the hand, in one weight.",
  category: "typography",
  keywords: ["korean font", "hangul", "gentle", "essay", "one weight"],
  notes: [noBold],
  font: {
    family: "Gowun Dodum",
    import: "Gowun_Dodum",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gowun-dodum",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gowun+Dodum",
  },
  about: {
    class: "sans",
    scripts: ["Korean", "Latin", "Vietnamese"],
    languages: ["ko"],
    latinKb: 13,
    sliced: true,
    suits: "essays, crafts and quiet brands in Korean",
    goesWith: [
      {
        font: "font-gowun-batang",
        for: "reading",
      },
      {
        font: "font-noto-sans-kr",
        for: "bold text",
      },
    ],
    copyright:
      "Copyright 2021 The Gowun Dodum Project Authors (https://github.com/yangheeryu/Gowun-Dodum)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gowundodum/OFL.txt",
  },
} as const satisfies Item;
