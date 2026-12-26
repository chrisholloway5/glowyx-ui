import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-el-messiri",
  title: "El Messiri",
  description: "A soft, curved Arabic grown out of the Latin and Cyrillic of Philosopher.",
  category: "typography",
  keywords: ["arabic font", "curved", "cyrillic", "culture", "rtl"],
  font: {
    family: "El Messiri",
    import: "El_Messiri",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/el-messiri",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/El+Messiri",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Cyrillic", "Latin"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 23,
    suits: "culture, cooking and wellness in Arabic",
    goesWith: [
      {
        font: "font-philosopher",
        for: "Latin headings",
      },
      {
        font: "font-tajawal",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015 The El Messiri Project Authors (https://github.com/Gue3bara/El-Messiri)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/elmessiri/OFL.txt",
  },
} as const satisfies Item;
