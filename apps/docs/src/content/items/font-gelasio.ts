import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gelasio",
  title: "Gelasio",
  description: "A French transitional serif with the exact widths of Georgia.",
  category: "typography",
  keywords: ["georgia alternative", "metric compatible", "transitional", "document"],
  font: {
    family: "Gelasio",
    import: "Gelasio",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/gelasio",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gelasio",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 34,
    suits: "documents and emails first set in Georgia",
    goesWith: [
      {
        font: "font-arimo",
        for: "headings",
      },
      {
        font: "font-work-sans",
        for: "headings",
      },
    ],
    copyright: "Copyright 2022 The Gelasio Project Authors (https://github.com/SorkinType/Gelasio)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gelasio/OFL.txt",
  },
} as const satisfies Item;
