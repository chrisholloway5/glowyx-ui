import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-inclusive-sans",
  title: "Inclusive Sans",
  description: "A sans with a slashed zero and distinct letter pairs, for readable text.",
  category: "typography",
  keywords: ["accessible font", "legibility", "slashed zero", "inclusive"],
  font: {
    family: "Inclusive Sans",
    import: "Inclusive_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/inclusive-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inclusive+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 29,
    suits: "public pages, forms and accessible products",
    goesWith: [
      {
        font: "font-atkinson-hyperlegible-mono",
        for: "codes",
      },
      {
        font: "font-literata",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2022 The Inclusive Sans Project Authors (https://github.com/LivKing/Inclusive-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/inclusivesans/OFL.txt",
  },
} as const satisfies Item;
