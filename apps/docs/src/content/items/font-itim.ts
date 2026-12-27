import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-itim",
  title: "Itim",
  description: "A round, casual Thai pen hand with loops, in one weight.",
  category: "typography",
  keywords: ["thai font", "handwriting", "looped", "casual", "one weight"],
  notes: [noBold],
  font: {
    family: "Itim",
    import: "Itim",
    variable: "--font-thai",
    fallback: "cursive",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/itim",
    weights: ["400"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Itim",
  },
  about: {
    class: "handwriting",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    latinKb: 45,
    suits: "cafes, recipes and notes in Thai",
    goesWith: [
      {
        font: "font-k2d",
        for: "text",
      },
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
    ],
    copyright:
      "Copyright (c) 2015, Cadson Demak (info@cadsondemak.com), Copyright (c) 2014, Pablo Impallari (www.impallari.com|impallari@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/itim/OFL.txt",
  },
} as const satisfies Item;
