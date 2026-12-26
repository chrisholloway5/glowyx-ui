import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-alegreya",
  title: "Alegreya",
  description: "A lively serif made for novels, with a calligrapher's rhythm.",
  category: "typography",
  keywords: ["novel", "literature", "calligraphic", "greek", "cyrillic"],
  font: {
    family: "Alegreya",
    import: "Alegreya",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/alegreya",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alegreya",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 42,
    suits: "novels, poems and literary magazines",
    goesWith: [
      {
        font: "font-alegreya-sans",
        for: "captions",
      },
      {
        font: "font-cabin",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2011 The Alegreya Project Authors (https://github.com/huertatipografica/Alegreya)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alegreya/OFL.txt",
  },
} as const satisfies Item;
