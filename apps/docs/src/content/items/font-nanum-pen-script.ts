import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-nanum-pen-script",
  title: "Nanum Pen Script",
  description: "A quick Korean ballpoint hand, for notes and captions.",
  category: "typography",
  keywords: ["korean font", "hangul", "handwriting", "note", "one weight"],
  notes: [noBold],
  font: {
    family: "Nanum Pen Script",
    import: "Nanum_Pen_Script",
    variable: "--font-korean",
    fallback: "cursive",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/nanum-pen-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nanum+Pen+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 15,
    sliced: true,
    suits: "menus, diaries and photo albums in Korean",
    goesWith: [
      {
        font: "font-nanum-gothic",
        for: "text",
      },
      {
        font: "font-gowun-dodum",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com), with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nanumpenscript/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
