import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-arvo",
  title: "Arvo",
  description: "A geometric slab with even strokes, in two weights and their italics.",
  category: "typography",
  keywords: ["geometric slab", "estonian", "screen", "headings"],
  font: {
    family: "Arvo",
    import: "Arvo",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/arvo",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Arvo",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    italic: true,
    latinKb: 17,
    suits: "headings, short texts and presentations",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010-2013, Anton Koovit (anton@korkork.com), with Reserved Font Name 'Arvo'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/arvo/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
