import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-hebrew",
  title: "Noto Serif Hebrew",
  description: "A Hebrew text serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["hebrew font", "noto", "book", "condensed", "rtl"],
  font: {
    family: "Noto Serif Hebrew",
    import: "Noto_Serif_Hebrew",
    variable: "--font-hebrew",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-hebrew",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Hebrew",
  },
  about: {
    class: "serif",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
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
    suits: "articles, prayers and footnotes in Hebrew",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-hebrew",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/hebrew)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifhebrew/OFL.txt",
  },
} as const satisfies Item;
