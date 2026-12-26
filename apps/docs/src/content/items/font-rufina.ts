import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-rufina",
  title: "Rufina",
  description: "A serif with the thick and thin of a flexible pen, somewhere near Bodoni.",
  category: "typography",
  keywords: ["pen", "bodoni", "calligraphic", "wine"],
  font: {
    family: "Rufina",
    import: "Rufina",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rufina",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rufina",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "wine, fashion and book titles",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-mulish",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2011-2012, Martin Sommaruga (martin@estudiotrama.com), with Reserved Font Name 'Rufina'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rufina/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
