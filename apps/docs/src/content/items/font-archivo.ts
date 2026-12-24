import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-archivo",
  title: "Archivo",
  description: "A grotesque from condensed to wide, for headlines and text in one family.",
  category: "typography",
  keywords: ["grotesque", "condensed", "wide", "news"],
  font: {
    family: "Archivo",
    import: "Archivo",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/archivo",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Archivo",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 62,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 35,
    suits: "headlines of any width, news and documentation",
    goesWith: [
      {
        font: "font-literata",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/archivo/OFL.txt",
  },
} as const satisfies Item;
