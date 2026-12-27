import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-telugu",
  title: "Noto Serif Telugu",
  description: "A Telugu text serif in nine weights, for articles and headings.",
  category: "typography",
  keywords: ["telugu font", "noto", "book", "article"],
  font: {
    family: "Noto Serif Telugu",
    import: "Noto_Serif_Telugu",
    variable: "--font-telugu",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-telugu",
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Telugu",
  },
  about: {
    class: "serif",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "articles and books in Telugu",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-telugu",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/telugu)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriftelugu/OFL.txt",
  },
} as const satisfies Item;
