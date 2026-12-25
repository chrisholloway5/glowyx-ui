import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-armenian",
  title: "Noto Serif Armenian",
  description: "An Armenian serif for reading, in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["armenian font", "noto", "book", "condensed"],
  font: {
    family: "Noto Serif Armenian",
    import: "Noto_Serif_Armenian",
    variable: "--font-armenian",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="hy"], [lang|="hy"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-armenian",
    subsets: ["armenian", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Armenian",
  },
  about: {
    class: "serif",
    scripts: ["Armenian", "Latin"],
    languages: ["hy"],
    axes: [
      {
        tag: "wdth",
        min: 62.5,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 42,
    suits: "articles and books in Armenian",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-armenian",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/armenian)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifarmenian/OFL.txt",
  },
} as const satisfies Item;
