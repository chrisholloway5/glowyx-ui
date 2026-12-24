import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto-slab",
  title: "Roboto Slab",
  description: "A geometric slab serif with an open rhythm, for headings and technical blogs.",
  category: "typography",
  keywords: ["slab serif", "headings", "material design", "blog"],
  font: {
    family: "Roboto Slab",
    import: "Roboto_Slab",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/roboto-slab",
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Roboto+Slab",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "headings, labels and technical blogs",
    goesWith: [
      {
        font: "font-roboto",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2018 The Roboto Slab Project Authors (https://github.com/googlefonts/robotoslab)",
    licenceText: "https://github.com/google/fonts/blob/main/apache/robotoslab/LICENSE.txt",
  },
} as const satisfies Item;
