import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-literata",
  title: "Literata",
  description: "A book serif drawn for e-readers, with Greek and Cyrillic as well as Latin.",
  category: "typography",
  keywords: ["ebook", "google play books", "long reading", "greek"],
  font: {
    family: "Literata",
    import: "Literata",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/literata",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Literata",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 7,
        max: 72,
        default: 14,
      },
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 51,
    suits: "e-books and long articles, also in Greek and Cyrillic",
    goesWith: [
      {
        font: "font-archivo",
        for: "headings",
      },
      {
        font: "font-manrope",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2017 The Literata Project Authors (https://github.com/googlefonts/literata)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/literata/OFL.txt",
  },
} as const satisfies Item;
