import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-carlito",
  title: "Carlito",
  description: "Lato cut to the widths of Calibri, so that documents keep their lines.",
  category: "typography",
  keywords: ["calibri alternative", "metric compatible", "office", "documents"],
  font: {
    family: "Carlito",
    import: "Carlito",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/carlito",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Carlito",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    italic: true,
    latinKb: 31,
    suits: "office documents shown on the web",
    goesWith: [
      {
        font: "font-lato",
        for: "headings",
      },
      {
        font: "font-noto-serif",
        for: "reading",
      },
    ],
    copyright:
      'Copyright 2013 The Carlito Project Authors (https://github.com/googlefonts/carlito), with Reserved Font Name "Carlito"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/carlito/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
