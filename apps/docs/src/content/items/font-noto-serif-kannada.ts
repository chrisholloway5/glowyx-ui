import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-kannada",
  title: "Noto Serif Kannada",
  description: "A Kannada text serif in nine weights, for articles and headings.",
  category: "typography",
  keywords: ["kannada font", "noto", "book", "article"],
  font: {
    family: "Noto Serif Kannada",
    import: "Noto_Serif_Kannada",
    variable: "--font-kannada",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="kn"], [lang|="kn"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-kannada",
    subsets: ["kannada", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Kannada",
  },
  about: {
    class: "serif",
    scripts: ["Kannada", "Latin"],
    languages: ["kn"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 36,
    suits: "articles and books in Kannada",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-kannada",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/kannada)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifkannada/OFL.txt",
  },
} as const satisfies Item;
