import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gaegu",
  title: "Gaegu",
  description: "A child-like Korean handwriting, loose and round, in regular and bold.",
  category: "typography",
  keywords: ["korean font", "hangul", "handwriting", "kids", "diary"],
  font: {
    family: "Gaegu",
    import: "Gaegu",
    variable: "--font-korean",
    fallback: "cursive",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gaegu",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gaegu",
  },
  about: {
    class: "handwriting",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 17,
    sliced: true,
    suits: "diaries, school and comics in Korean",
    goesWith: [
      {
        font: "font-nanum-gothic",
        for: "text",
      },
      {
        font: "font-noto-sans-kr",
        for: "text",
      },
    ],
    copyright: "Copyright 2018 The Gaegu Project Authors",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gaegu/OFL.txt",
  },
} as const satisfies Item;
