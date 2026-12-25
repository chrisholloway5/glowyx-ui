import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-montagu-slab",
  title: "Montagu Slab",
  description: "A 19th-century display slab whose contrast grows with its size.",
  category: "typography",
  keywords: ["optical size", "display slab", "victorian", "book title"],
  font: {
    family: "Montagu Slab",
    import: "Montagu_Slab",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/montagu-slab",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Montagu+Slab",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 16,
        max: 144,
        default: 144,
      },
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    latinKb: 46,
    suits: "book titles, magazines and large headings",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2020 The Montagu Slab Project Authors (https://github.com/floriankarsten/montagu-slab)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/montaguslab/OFL.txt",
  },
} as const satisfies Item;
