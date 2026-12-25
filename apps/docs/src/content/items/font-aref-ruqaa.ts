import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-aref-ruqaa",
  title: "Aref Ruqaa",
  description: "The everyday ruqaa hand of Arabic, short and slanting, for titles.",
  category: "typography",
  keywords: ["arabic font", "ruqaa", "handwriting", "calligraphy", "rtl"],
  font: {
    family: "Aref Ruqaa",
    import: "Aref_Ruqaa",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/aref-ruqaa",
    weights: ["400", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Aref+Ruqaa",
  },
  about: {
    class: "display",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    latinKb: 15,
    suits: "poems, invitations and book titles in Arabic",
    goesWith: [
      {
        font: "font-amiri",
        for: "text",
      },
      {
        font: "font-noto-naskh-arabic",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015-2020 The Aref Ruqaa Project Authors (https://github.com/alif-type/aref-ruqaa), with Reserved Font Name EURM10.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/arefruqaa/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
