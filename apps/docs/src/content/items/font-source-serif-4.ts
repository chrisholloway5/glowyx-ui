import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-source-serif-4",
  title: "Source Serif 4",
  description: "A sober reading serif with shapes for captions, text and headlines.",
  category: "typography",
  keywords: ["source serif pro", "adobe", "articles", "reports"],
  font: {
    family: "Source Serif 4",
    import: "Source_Serif_4",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/source-serif-4",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Serif+4",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 8,
        max: 60,
        default: 14,
      },
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 50,
    suits: "articles, documentation and reports",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2014 The Source Serif 4 Project Authors (https://github.com/adobe-fonts/source-serif)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sourceserif4/OFL.txt",
  },
} as const satisfies Item;
