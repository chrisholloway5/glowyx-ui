import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-sinhala",
  title: "Noto Serif Sinhala",
  description: "A Sinhala text serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["sinhala font", "sri lanka", "noto", "condensed"],
  font: {
    family: "Noto Serif Sinhala",
    import: "Noto_Serif_Sinhala",
    variable: "--font-sinhala",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="si"], [lang|="si"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-sinhala",
    subsets: ["sinhala", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Sinhala",
  },
  about: {
    class: "serif",
    scripts: ["Sinhala", "Latin"],
    languages: ["si"],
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
    latinKb: 28,
    suits: "articles and books in Sinhala",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-sinhala",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/sinhala)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifsinhala/OFL.txt",
  },
} as const satisfies Item;
