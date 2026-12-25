import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tiro-devanagari-hindi",
  title: "Tiro Devanagari Hindi",
  description: "A literary Devanagari from an Indian classics series, with Hindi forms.",
  category: "typography",
  keywords: ["hindi font", "literature", "book", "traditional", "one weight"],
  notes: [noBold],
  font: {
    family: "Tiro Devanagari Hindi",
    import: "Tiro_Devanagari_Hindi",
    variable: "--font-devanagari",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="hi"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/tiro-devanagari-hindi",
    weights: ["400"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tiro+Devanagari+Hindi",
  },
  about: {
    class: "serif",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi"],
    italic: true,
    latinKb: 26,
    suits: "novels, poems and classics in Hindi",
    goesWith: [
      {
        font: "font-hind",
        for: "captions",
      },
      {
        font: "font-mukta",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2020 The Indigo Project Authors (https://github.com/TiroTypeworks/Indigo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tirodevanagarihindi/OFL.txt",
  },
} as const satisfies Item;
