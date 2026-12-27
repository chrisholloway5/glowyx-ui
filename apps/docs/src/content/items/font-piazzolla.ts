import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-piazzolla",
  title: "Piazzolla",
  description: "A tight, angular serif that saves space in newspapers.",
  category: "typography",
  keywords: ["newspaper", "compact", "small text", "argentina", "greek"],
  font: {
    family: "Piazzolla",
    import: "Piazzolla",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/piazzolla",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Piazzolla",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 8,
        max: 30,
        default: 14,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 33,
    suits: "newspapers, footnotes and dense columns",
    goesWith: [
      {
        font: "font-archivo",
        for: "headings",
      },
      {
        font: "font-roboto-condensed",
        for: "tables",
      },
    ],
    copyright:
      "Copyright 2018 The Piazzolla Project Authors (https://github.com/huertatipografica/piazzolla)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/piazzolla/OFL.txt",
  },
} as const satisfies Item;
