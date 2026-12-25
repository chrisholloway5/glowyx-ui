import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tiro-gurmukhi",
  title: "Tiro Gurmukhi",
  description: "A literary Gurmukhi in the tradition of printed Punjabi books.",
  category: "typography",
  keywords: ["punjabi font", "sikh", "literature", "book", "one weight"],
  notes: [noBold],
  font: {
    family: "Tiro Gurmukhi",
    import: "Tiro_Gurmukhi",
    variable: "--font-gurmukhi",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="pa"], [lang|="pa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/tiro-gurmukhi",
    weights: ["400"],
    subsets: ["gurmukhi", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tiro+Gurmukhi",
  },
  about: {
    class: "serif",
    scripts: ["Gurmukhi", "Latin"],
    languages: ["pa"],
    italic: true,
    latinKb: 26,
    suits: "poems, prayers and prose in Punjabi",
    goesWith: [
      {
        font: "font-mukta-mahee",
        for: "the interface",
      },
      {
        font: "font-noto-sans-gurmukhi",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2020 The Indigo Project Authors (https://github.com/TiroTypeworks/Indigo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tirogurmukhi/OFL.txt",
  },
} as const satisfies Item;
