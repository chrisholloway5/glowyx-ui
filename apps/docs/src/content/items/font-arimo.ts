import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-arimo",
  title: "Arimo",
  description: "A sans with the exact widths of Arial, for documents that must not reflow.",
  category: "typography",
  keywords: ["arial alternative", "metric compatible", "office", "liberation sans"],
  font: {
    family: "Arimo",
    import: "Arimo",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/arimo",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Arimo",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 20,
    suits: "documents, PDFs and emails first set in Arial",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "reading",
      },
      {
        font: "font-noto-sans-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2026 The Arimo Project Authors (https://github.com/googlefonts/arimo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/arimo/OFL.txt",
  },
} as const satisfies Item;
