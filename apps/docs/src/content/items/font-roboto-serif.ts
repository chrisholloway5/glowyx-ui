import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto-serif",
  title: "Roboto Serif",
  description: "Roboto's reading face, with widths and optical sizes up to large headlines.",
  category: "typography",
  keywords: ["roboto", "optical size", "interface", "reading"],
  font: {
    family: "Roboto Serif",
    import: "Roboto_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/roboto-serif",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "GRAD",
        min: -50,
        max: 100,
        default: 0,
      },
      {
        tag: "opsz",
        min: 8,
        max: 144,
        default: 14,
      },
      {
        tag: "wdth",
        min: 50,
        max: 150,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "full.css",
    italic: true,
    latinKb: 66,
    suits: "articles inside apps set in Roboto",
    goesWith: [
      {
        font: "font-roboto",
        for: "the interface",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2020 The Roboto Serif Project Authors (https://github.com/googlefonts/RobotoSerif)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/robotoserif/OFL.txt",
  },
} as const satisfies Item;
