import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mulish",
  title: "Mulish",
  description: "A spare sans whose a has one storey and whose curves are nearly round.",
  category: "typography",
  keywords: ["muli", "minimal", "start page", "app"],
  font: {
    family: "Mulish",
    import: "Mulish",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/mulish",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mulish",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 1000,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 31,
    suits: "start pages, small shops and short texts",
    goesWith: [
      {
        font: "font-playfair-display",
        for: "headings",
      },
      {
        font: "font-merriweather",
        for: "reading",
      },
    ],
    copyright: "Copyright 2016 The Mulish Project Authors (https://github.com/googlefonts/mulish)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mulish/OFL.txt",
  },
} as const satisfies Item;
