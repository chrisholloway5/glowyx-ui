import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-prata",
  title: "Prata",
  description: "A sharp didone with drop-shaped endings, for large elegant titles.",
  category: "typography",
  keywords: ["didone", "elegant", "fashion", "cyrillic", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Prata",
    import: "Prata",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/prata",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Prata",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 19,
    suits: "fashion, hotels and magazine titles",
    goesWith: [
      {
        font: "font-montserrat",
        for: "text",
      },
      {
        font: "font-lato",
        for: "text",
      },
    ],
    copyright: "Copyright 2011 The Prata Project Authors (https://github.com/cyrealtype/Prata)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/prata/OFL.txt",
  },
} as const satisfies Item;
