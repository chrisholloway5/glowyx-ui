import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-podkova",
  title: "Podkova",
  description: "A single-stroke slab with slanted ends; its name is Russian for horseshoe.",
  category: "typography",
  keywords: ["horseshoe", "cyrillic", "russian", "monoline"],
  font: {
    family: "Podkova",
    import: "Podkova",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/podkova",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Podkova",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 24,
    suits: "headings and short texts in Cyrillic and Latin",
    goesWith: [
      {
        font: "font-pt-sans",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright 2011 The Podkova Project Authors (https://github.com/cyrealtype/Podkova)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/podkova/OFL.txt",
  },
} as const satisfies Item;
