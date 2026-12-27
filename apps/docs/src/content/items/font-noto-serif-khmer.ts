import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-khmer",
  title: "Noto Serif Khmer",
  description: "A Khmer serif with contrast, in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "noto", "condensed"],
  font: {
    family: "Noto Serif Khmer",
    import: "Noto_Serif_Khmer",
    variable: "--font-khmer",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-khmer",
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Khmer",
  },
  about: {
    class: "serif",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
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
    latinKb: 29,
    suits: "articles and titles in Khmer",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-khmer",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/khmer)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifkhmer/OFL.txt",
  },
} as const satisfies Item;
