import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-gurmukhi",
  title: "Noto Serif Gurmukhi",
  description: "A Gurmukhi serif in nine weights, for Punjabi articles and titles.",
  category: "typography",
  keywords: ["punjabi font", "noto", "article", "book"],
  font: {
    family: "Noto Serif Gurmukhi",
    import: "Noto_Serif_Gurmukhi",
    variable: "--font-gurmukhi",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="pa"], [lang|="pa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-gurmukhi",
    subsets: ["gurmukhi", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Gurmukhi",
  },
  about: {
    class: "serif",
    scripts: ["Gurmukhi", "Latin"],
    languages: ["pa"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 29,
    suits: "news, poems and books in Punjabi",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-gurmukhi",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/gurmukhi)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifgurmukhi/OFL.txt",
  },
} as const satisfies Item;
