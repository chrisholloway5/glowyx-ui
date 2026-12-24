import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-merriweather",
  title: "Merriweather",
  description: "A sturdy serif with open letters, for long articles on screens.",
  category: "typography",
  keywords: ["blog", "article font", "book", "reading"],
  font: {
    family: "Merriweather",
    import: "Merriweather",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/merriweather",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Merriweather",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 18,
        max: 144,
        default: 18,
      },
      {
        tag: "wdth",
        min: 87,
        max: 112,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "standard.css",
    italic: true,
    latinKb: 95,
    suits: "long articles, books and learning",
    goesWith: [
      {
        font: "font-open-sans",
        for: "the interface",
      },
    ],
    copyright:
      'Copyright 2020 The Merriweather Project Authors (https://github.com/EbenSorkin/Merriweather4) with Reserved Font Name "Merriweather".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/merriweather/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
