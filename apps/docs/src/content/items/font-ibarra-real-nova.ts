import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibarra-real-nova",
  title: "Ibarra Real Nova",
  description: "A revival of the type of a famous Don Quixote, printed in Madrid in 1780.",
  category: "typography",
  keywords: ["spanish", "don quixote", "revival", "book"],
  font: {
    family: "Ibarra Real Nova",
    import: "Ibarra_Real_Nova",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/ibarra-real-nova",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Ibarra+Real+Nova",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 26,
    suits: "Spanish classics, history and fine books",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "headings",
      },
      {
        font: "font-lato",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2007 The Ibarra Real Nova Project Authors (https://github.com/googlefonts/ibarrareal)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibarrarealnova/OFL.txt",
  },
} as const satisfies Item;
