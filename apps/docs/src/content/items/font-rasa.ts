import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-rasa",
  title: "Rasa",
  description: "A Gujarati text serif for long articles, grown together with Yrsa's Latin.",
  category: "typography",
  keywords: ["gujarati font", "news", "reading", "yrsa"],
  font: {
    family: "Rasa",
    import: "Rasa",
    variable: "--font-gujarati",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="gu"], [lang|="gu"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/rasa",
    subsets: ["gujarati", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rasa",
  },
  about: {
    class: "serif",
    scripts: ["Gujarati", "Latin", "Vietnamese"],
    languages: ["gu"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 47,
    suits: "articles and books in Gujarati and English",
    goesWith: [
      {
        font: "font-hind-vadodara",
        for: "the interface",
      },
      {
        font: "font-yrsa",
        for: "texts in Latin letters alone",
      },
    ],
    copyright:
      "Copyright 2015 The Yrsa-Rasa Project Authors (https://github.com/rosettatype/yrsa-rasa/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rasa/OFL.txt",
  },
} as const satisfies Item;
