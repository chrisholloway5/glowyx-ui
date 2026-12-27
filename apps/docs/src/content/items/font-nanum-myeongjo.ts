import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-nanum-myeongjo",
  title: "Nanum Myeongjo",
  description: "A Korean serif with brush-like endings, for articles and books.",
  category: "typography",
  keywords: ["korean font", "hangul", "myeongjo", "book"],
  font: {
    family: "Nanum Myeongjo",
    import: "Nanum_Myeongjo",
    variable: "--font-korean",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/nanum-myeongjo",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nanum+Myeongjo",
  },
  about: {
    class: "serif",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 21,
    sliced: true,
    suits: "news, poems and long reading in Korean",
    goesWith: [
      {
        font: "font-nanum-gothic",
        for: "the interface",
      },
      {
        font: "font-noto-serif-kr",
        for: "heavy titles",
      },
    ],
    copyright:
      "Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com), with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nanummyeongjo/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
