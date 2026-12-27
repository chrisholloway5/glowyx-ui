import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mali",
  title: "Mali",
  description: "A schoolchild's Thai handwriting, round and carefree, in several weights.",
  category: "typography",
  keywords: ["thai font", "handwriting", "school", "kids"],
  font: {
    family: "Mali",
    import: "Mali",
    variable: "--font-thai",
    fallback: "cursive",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mali",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mali",
  },
  about: {
    class: "handwriting",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 18,
    suits: "children's books, schools and notes in Thai",
    goesWith: [
      {
        font: "font-k2d",
        for: "text",
      },
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
    ],
    copyright: "Copyright 2018 The Mali Project Authors (https://github.com/cadsondemak/Mali)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mali/OFL.txt",
  },
} as const satisfies Item;
