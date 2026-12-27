import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-nanum-gothic-coding",
  title: "Nanum Gothic Coding",
  description: "A code font in which Hangul and Latin letters line up in columns.",
  category: "typography",
  keywords: ["korean code font", "hangul", "programming", "columns"],
  font: {
    family: "Nanum Gothic Coding",
    import: "Nanum_Gothic_Coding",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/nanum-gothic-coding",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nanum+Gothic+Coding",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Korean"],
    latinKb: 14,
    sliced: true,
    suits: "code with Korean comments, and terminals",
    goesWith: [
      {
        font: "font-noto-sans-kr",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010, NHN Corporation (http://www.nhncorp.com), with Reserved Font Name Nanum, Naver Nanum, NanumGothic, Naver NanumGothic, NanumMyeongjo, Naver NanumMyeongjo, NanumBrush, Naver NanumBrush, NanumPen, Naver NanumPen.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nanumgothiccoding/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
