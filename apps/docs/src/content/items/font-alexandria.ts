import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-alexandria",
  title: "Alexandria",
  description: "Montserrat's Arabic companion, wide and geometric.",
  category: "typography",
  keywords: ["arabic font", "montserrat", "geometric", "brand", "rtl"],
  font: {
    family: "Alexandria",
    import: "Alexandria",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/alexandria",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alexandria",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 31,
    suits: "brands and landing pages in Arabic and English",
    goesWith: [
      {
        font: "font-montserrat",
        for: "Latin headings",
      },
      {
        font: "font-tajawal",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Alexandria Project Authors (https://github.com/Gue3bara/Alexandria)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alexandria/OFL.txt",
  },
} as const satisfies Item;
