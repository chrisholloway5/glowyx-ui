import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-baskervville",
  title: "Baskervville",
  description: "A French reading of Baskerville, sold in Strasbourg in the 19th century.",
  category: "typography",
  keywords: ["baskerville", "french", "revival", "book"],
  font: {
    family: "Baskervville",
    import: "Baskervville",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/baskervville",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Baskervville",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 31,
    suits: "books, essays and cultural programmes",
    goesWith: [
      {
        font: "font-montserrat",
        for: "headings",
      },
      {
        font: "font-work-sans",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2018 The Baskervville Project Authors (https://github.com/anrt-type/ANRT-Baskervville)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/baskervville/OFL.txt",
  },
} as const satisfies Item;
