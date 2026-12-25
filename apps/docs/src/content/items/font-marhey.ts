import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-marhey",
  title: "Marhey",
  description: "A bouncy hand-lettered Arabic with thick and thin strokes.",
  category: "typography",
  keywords: ["arabic font", "playful", "kids", "hand lettering", "rtl"],
  font: {
    family: "Marhey",
    import: "Marhey",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/marhey",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Marhey",
  },
  about: {
    class: "display",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 25,
    suits: "children, sweets and party pages in Arabic",
    goesWith: [
      {
        font: "font-tajawal",
        for: "text",
      },
      {
        font: "font-almarai",
        for: "text",
      },
    ],
    copyright: "Copyright 2022 The Marhey Project Authors (https://github.com/namelatype/Marhey)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/marhey/OFL.txt",
  },
} as const satisfies Item;
