import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-andada-pro",
  title: "Andada Pro",
  description: "A soft slab serif made for texts in Spanish and Guaraní.",
  category: "typography",
  keywords: ["guarani", "spanish", "slab serif", "bilingual"],
  font: {
    family: "Andada Pro",
    import: "Andada_Pro",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/andada-pro",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Andada+Pro",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 840,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 36,
    suits: "bilingual books, schools and essays",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-asap",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2011 The Andada Pro Project Authors (https://github.com/huertatipografica/Andada)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/andadapro/OFL.txt",
  },
} as const satisfies Item;
