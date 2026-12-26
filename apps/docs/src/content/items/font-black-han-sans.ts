import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-black-han-sans",
  title: "Black Han Sans",
  description: "A very heavy, compact Korean face for headlines and thumbnails.",
  category: "typography",
  keywords: ["korean font", "hangul", "black", "headline", "poster", "one weight"],
  notes: [noBold],
  font: {
    family: "Black Han Sans",
    import: "Black_Han_Sans",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/black-han-sans",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Black+Han+Sans",
  },
  about: {
    class: "display",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 9,
    sliced: true,
    suits: "posters, thumbnails and sales in Korean",
    goesWith: [
      {
        font: "font-noto-sans-kr",
        for: "text",
      },
      {
        font: "font-gothic-a1",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015 The Black Han Sans Project Authors (https://github.com/zesstype/Black-Han-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/blackhansans/OFL.txt",
  },
} as const satisfies Item;
