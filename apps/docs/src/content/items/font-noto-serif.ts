import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif",
  title: "Noto Serif",
  description: "The serif beside Noto Sans, for reading in Latin, Greek and Cyrillic.",
  category: "typography",
  keywords: ["multilingual font", "greek", "cyrillic", "reading"],
  font: {
    family: "Noto Serif",
    import: "Noto_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/noto-serif",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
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
    italic: true,
    latinKb: 36,
    suits: "reading in many languages",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserif/OFL.txt",
  },
} as const satisfies Item;
