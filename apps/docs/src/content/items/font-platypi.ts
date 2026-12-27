import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-platypi",
  title: "Platypi",
  description: "A text serif with sharp, heavy wedges, as odd a mix as the platypus.",
  category: "typography",
  keywords: ["wedge serif", "australian", "quirky", "magazine"],
  font: {
    family: "Platypi",
    import: "Platypi",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/platypi",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Platypi",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 42,
    suits: "magazines, culture and headings with an edge",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-karla",
        for: "captions",
      },
    ],
    copyright: "Copyright 2024 The Platypi Project Authors (https://github.com/d-sargent/platypi)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/platypi/OFL.txt",
  },
} as const satisfies Item;
