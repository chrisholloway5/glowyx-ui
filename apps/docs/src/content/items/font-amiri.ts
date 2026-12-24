import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-amiri",
  title: "Amiri",
  description: "A classical Arabic book face with full vowel signs, for poems and scripture.",
  category: "typography",
  keywords: ["arabic font", "quran", "naskh", "vowel marks", "rtl"],
  font: {
    family: "Amiri",
    import: "Amiri",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/amiri",
    weights: ["400", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Amiri",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    italic: true,
    latinKb: 19,
    suits: "Arabic books, poems and vocalised texts",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2010-2022 The Amiri Project Authors (https://github.com/aliftype/amiri).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/amiri/OFL.txt",
  },
} as const satisfies Item;
