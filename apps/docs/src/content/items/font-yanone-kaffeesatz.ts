import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-yanone-kaffeesatz",
  title: "Yanone Kaffeesatz",
  description: "A narrow coffee-house sans, bold as the 1920s and thin as today.",
  category: "typography",
  keywords: ["coffee", "cafe", "condensed", "menu", "cyrillic"],
  font: {
    family: "Yanone Kaffeesatz",
    import: "Yanone_Kaffeesatz",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/yanone-kaffeesatz",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yanone+Kaffeesatz",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 26,
    suits: "cafes, menus and event bills",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-alegreya-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2010 The Yanone Kaffeesatz Project Authors (https://github.com/yanone/kaffeesatz)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yanonekaffeesatz/OFL.txt",
  },
} as const satisfies Item;
