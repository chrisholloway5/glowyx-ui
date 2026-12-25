import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-tangerine",
  title: "Tangerine",
  description: "A tiny chancery italic with tall stems; set it at 40 px and above.",
  category: "typography",
  keywords: ["chancery", "italic", "calligraphy", "renaissance"],
  font: {
    family: "Tangerine",
    import: "Tangerine",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/tangerine",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tangerine",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 23,
    suits: "poems, name cards and chapter titles",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
      {
        font: "font-cormorant-garamond",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, Toshi Omagari (tosche@mac.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tangerine/OFL.txt",
  },
} as const satisfies Item;
