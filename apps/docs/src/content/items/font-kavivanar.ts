import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-kavivanar",
  title: "Kavivanar",
  description: "A slanting Tamil handwriting, a little bold, with a Latin to match.",
  category: "typography",
  keywords: ["tamil font", "handwriting", "poem", "slanted", "one weight"],
  notes: [noBold],
  font: {
    family: "Kavivanar",
    import: "Kavivanar",
    variable: "--font-tamil",
    fallback: "cursive",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/kavivanar",
    weights: ["400"],
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kavivanar",
  },
  about: {
    class: "display",
    scripts: ["Tamil", "Latin"],
    languages: ["ta"],
    latinKb: 11,
    suits: "Tamil poems, quotes and greeting cards",
    goesWith: [
      {
        font: "font-hind-madurai",
        for: "text",
      },
      {
        font: "font-catamaran",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2015, Tharique Azeez (http://thariqueazeez.com|zeezat@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kavivanar/OFL.txt",
  },
} as const satisfies Item;
