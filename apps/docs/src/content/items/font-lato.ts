import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lato",
  title: "Lato",
  description: "A warm sans with half-round details that still looks serious in a report.",
  category: "typography",
  keywords: ["company site", "presentation", "body text", "corporate"],
  font: {
    family: "Lato",
    import: "Lato",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/lato",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lato",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 23,
    suits: "company sites, presentations and body text",
    goesWith: [
      {
        font: "font-playfair-display",
        for: "headings",
      },
    ],
    copyright:
      'Copyright (c) 2010-2014 by tyPoland Lukasz Dziedzic (team@latofonts.com) with Reserved Font Name "Lato"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lato/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
