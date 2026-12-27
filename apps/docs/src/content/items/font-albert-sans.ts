import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-albert-sans",
  title: "Albert Sans",
  description: "A geometric sans after Scandinavian architects of the early 20th century.",
  category: "typography",
  keywords: ["scandinavian", "geometric sans", "architecture", "interior"],
  font: {
    family: "Albert Sans",
    import: "Albert_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/albert-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Albert+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 32,
    suits: "architecture, interiors and calm product pages",
    goesWith: [
      {
        font: "font-literata",
        for: "reading",
      },
      {
        font: "font-instrument-serif",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2021 The Albert Sans Project Authors (https://github.com/usted/Albert-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/albertsans/OFL.txt",
  },
} as const satisfies Item;
