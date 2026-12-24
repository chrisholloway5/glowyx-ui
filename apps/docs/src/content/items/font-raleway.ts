import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-raleway",
  title: "Raleway",
  description: "A slender sans with a crossed w, at home in light headings and portfolios.",
  category: "typography",
  keywords: ["thin", "portfolio", "fashion", "light headings"],
  font: {
    family: "Raleway",
    import: "Raleway",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/raleway",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Raleway",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 47,
    suits: "portfolios, fashion and headings in light weights",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "long texts",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright:
      'Copyright 2010 The Raleway Project Authors (impallari@gmail.com), with Reserved Font Name "Raleway".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/raleway/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
