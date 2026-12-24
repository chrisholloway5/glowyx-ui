import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-fraunces",
  title: "Fraunces",
  description: "A soft old-style serif whose quirks you can turn up or down.",
  category: "typography",
  keywords: ["wonky", "soft serif", "old style", "food", "brand"],
  font: {
    family: "Fraunces",
    import: "Fraunces",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/fraunces",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fraunces",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "SOFT",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "WONK",
        min: 0,
        max: 1,
        default: 0,
      },
      {
        tag: "opsz",
        min: 9,
        max: 144,
        default: 14,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "full.css",
    italic: true,
    latinKb: 36,
    suits: "headings with a personality, food and crafts",
    goesWith: [
      {
        font: "font-figtree",
        for: "body text",
      },
      {
        font: "font-inter",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2018 The Fraunces Project Authors (https://github.com/undercasetype/Fraunces)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/fraunces/OFL.txt",
  },
} as const satisfies Item;
