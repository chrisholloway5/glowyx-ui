import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-malayalam",
  title: "Noto Serif Malayalam",
  description: "A Malayalam text serif in nine weights, for articles and headings.",
  category: "typography",
  keywords: ["malayalam font", "noto", "book", "article"],
  font: {
    family: "Noto Serif Malayalam",
    import: "Noto_Serif_Malayalam",
    variable: "--font-malayalam",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ml"], [lang|="ml"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-malayalam",
    subsets: ["malayalam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Malayalam",
  },
  about: {
    class: "serif",
    scripts: ["Malayalam", "Latin"],
    languages: ["ml"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "articles and books in Malayalam",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-malayalam",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/malayalam)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifmalayalam/OFL.txt",
  },
} as const satisfies Item;
