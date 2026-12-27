import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-georgian",
  title: "Noto Serif Georgian",
  description: "A Georgian serif with contrast, in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["georgian font", "mkhedruli", "noto", "book"],
  font: {
    family: "Noto Serif Georgian",
    import: "Noto_Serif_Georgian",
    variable: "--font-georgian",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ka"], [lang|="ka"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-georgian",
    subsets: ["georgian", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Georgian",
  },
  about: {
    class: "serif",
    scripts: ["Georgian", "Latin"],
    languages: ["ka"],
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
    latinKb: 34,
    suits: "articles and books in Georgian",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-georgian",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/georgian)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifgeorgian/OFL.txt",
  },
} as const satisfies Item;
