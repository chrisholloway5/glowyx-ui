import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-do-hyeon",
  title: "Do Hyeon",
  description: "A square, cut-paper Korean headline face from a food-delivery company.",
  category: "typography",
  keywords: ["korean font", "hangul", "headline", "sign", "one weight"],
  notes: [noBold],
  font: {
    family: "Do Hyeon",
    import: "Do_Hyeon",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/do-hyeon",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Do+Hyeon",
  },
  about: {
    class: "display",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 10,
    sliced: true,
    suits: "food, sales and headlines in Korean",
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
    copyright: "Copyright 2018 The Do Hyeon Project Authors",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dohyeon/OFL.txt",
  },
} as const satisfies Item;
