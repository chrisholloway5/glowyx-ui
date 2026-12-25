import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-faustina",
  title: "Faustina",
  description: "A news serif with firm serifs and a tall x-height, for articles and books.",
  category: "typography",
  keywords: ["newspaper", "magazine", "editorial", "book"],
  font: {
    family: "Faustina",
    import: "Faustina",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/faustina",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Faustina",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 28,
    suits: "newspapers, magazines and long articles",
    goesWith: [
      {
        font: "font-archivo",
        for: "headings",
      },
      {
        font: "font-chivo",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2016 The Faustina Project Authors (https://github.com/Omnibus-Type/Faustina)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/faustina/OFL.txt",
  },
} as const satisfies Item;
