import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-devanagari",
  title: "Noto Serif Devanagari",
  description: "A Devanagari serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["hindi font", "marathi", "nepali", "noto", "condensed"],
  font: {
    family: "Noto Serif Devanagari",
    import: "Noto_Serif_Devanagari",
    variable: "--font-devanagari",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-devanagari",
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Devanagari",
  },
  about: {
    class: "serif",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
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
    suits: "articles in Hindi, Marathi and Nepali",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-devanagari",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/devanagari)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifdevanagari/OFL.txt",
  },
} as const satisfies Item;
