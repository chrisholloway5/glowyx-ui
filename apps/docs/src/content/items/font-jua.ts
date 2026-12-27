import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-jua",
  title: "Jua",
  description: "A thick, round Korean face like old painted shop signs.",
  category: "typography",
  keywords: ["korean font", "hangul", "round", "sign", "kids", "one weight"],
  notes: [noBold],
  font: {
    family: "Jua",
    import: "Jua",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/jua",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Jua",
  },
  about: {
    class: "display",
    scripts: ["Korean", "Latin"],
    languages: ["ko"],
    latinKb: 16,
    sliced: true,
    suits: "snacks, children and cheerful menus in Korean",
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
    copyright: "Copyright 2018 The Jua Project Authors",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/jua/OFL.txt",
  },
} as const satisfies Item;
