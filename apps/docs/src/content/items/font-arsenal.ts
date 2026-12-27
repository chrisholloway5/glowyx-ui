import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-arsenal",
  title: "Arsenal",
  description: "A Ukrainian text sans with a little contrast, winner of a 2011 contest in Kyiv.",
  category: "typography",
  keywords: ["ukrainian", "cyrillic", "contrast", "book"],
  font: {
    family: "Arsenal",
    import: "Arsenal",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/arsenal",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Arsenal",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 18,
    suits: "Ukrainian books, culture and long texts",
    goesWith: [
      {
        font: "font-lora",
        for: "headings",
      },
      {
        font: "font-playfair-display",
        for: "headings",
      },
    ],
    copyright: "Copyright 2012 The Arsenal Project Authors (andrij.design@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/arsenal/OFL.txt",
  },
} as const satisfies Item;
