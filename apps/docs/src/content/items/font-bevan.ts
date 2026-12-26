import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bevan",
  title: "Bevan",
  description: "A heavy 1930s advertising slab, remade in one weight with an italic.",
  category: "typography",
  keywords: ["1930s", "advertising", "heavy slab", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Bevan",
    import: "Bevan",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bevan",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bevan",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 20,
    suits: "posters, sale signs and sport",
    goesWith: [
      {
        font: "font-libre-franklin",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Bevan Project Authors (https://github.com/googlefonts/BevanFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bevan/OFL.txt",
  },
} as const satisfies Item;
