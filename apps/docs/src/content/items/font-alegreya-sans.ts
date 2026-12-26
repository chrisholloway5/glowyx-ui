import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-alegreya-sans",
  title: "Alegreya Sans",
  description: "A calligraphic sans with a lively rhythm, made for long literary texts.",
  category: "typography",
  keywords: ["calligraphic", "humanist sans", "book", "literature"],
  font: {
    family: "Alegreya Sans",
    import: "Alegreya_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/alegreya-sans",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alegreya+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    italic: true,
    latinKb: 23,
    suits: "books, poetry and captions beside a serif",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "headings",
      },
      {
        font: "font-spectral",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2013 The Alegreya Sans Project Authors (https://github.com/huertatipografica/Alegreya-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alegreyasans/OFL.txt",
  },
} as const satisfies Item;
