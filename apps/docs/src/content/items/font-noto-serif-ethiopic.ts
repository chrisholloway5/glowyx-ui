import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-ethiopic",
  title: "Noto Serif Ethiopic",
  description: "An Ethiopic serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["amharic font", "tigrinya", "noto", "book"],
  font: {
    family: "Noto Serif Ethiopic",
    import: "Noto_Serif_Ethiopic",
    variable: "--font-ethiopic",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="am"], [lang|="ti"], [lang|="am"] :is(h1, h2, h3, h4, h5, h6), [lang|="ti"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-ethiopic",
    subsets: ["ethiopic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Ethiopic",
  },
  about: {
    class: "serif",
    scripts: ["Ethiopic", "Latin"],
    languages: ["am", "ti"],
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
    suits: "articles and books in Amharic and Tigrinya",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-ethiopic",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/ethiopic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifethiopic/OFL.txt",
  },
} as const satisfies Item;
