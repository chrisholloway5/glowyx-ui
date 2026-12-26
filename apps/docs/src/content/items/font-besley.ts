import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-besley",
  title: "Besley",
  description: "A Clarendon in the manner of 1845, with soft corners and six weights.",
  category: "typography",
  keywords: ["clarendon", "antique slab", "victorian", "wood type"],
  font: {
    family: "Besley",
    import: "Besley",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/besley",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Besley",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 37,
    suits: "headings, labels and old-fashioned shops",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-libre-franklin",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Besley Project Authors (https://github.com/indestructible-type/Besley)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/besley/OFL.txt",
  },
} as const satisfies Item;
