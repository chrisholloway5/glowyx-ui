import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-libre-bodoni",
  title: "Libre Bodoni",
  description: "The American Bodoni of the early 1900s, sturdy enough for short texts.",
  category: "typography",
  keywords: ["bodoni", "didone", "fashion", "magazine"],
  font: {
    family: "Libre Bodoni",
    import: "Libre_Bodoni",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/libre-bodoni",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Bodoni",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 25,
    suits: "magazines, fashion and quotations",
    goesWith: [
      {
        font: "font-montserrat",
        for: "text",
      },
      {
        font: "font-libre-franklin",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2012 The Libre Bodoni Project Authors (https://github.com/googlefonts/Libre-Bodoni/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/librebodoni/OFL.txt",
  },
} as const satisfies Item;
