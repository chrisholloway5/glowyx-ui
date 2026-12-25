import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-nanum-gothic",
  title: "Nanum Gothic",
  description: "A soft Korean gothic in wide use, for text and simple headings.",
  category: "typography",
  keywords: ["korean font", "hangul", "naver", "body text"],
  font: {
    family: "Nanum Gothic",
    import: "Nanum_Gothic",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/nanum-gothic",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nanum+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 18,
    sliced: true,
    suits: "sites, blogs and documents in Korean",
    goesWith: [
      {
        font: "font-nanum-myeongjo",
        for: "reading",
      },
      {
        font: "font-nanum-gothic-coding",
        for: "code",
      },
    ],
    copyright:
      "Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com), with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nanumgothic/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
