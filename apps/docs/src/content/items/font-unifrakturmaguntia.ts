import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-unifrakturmaguntia",
  title: "UnifrakturMaguntia",
  description: "A German Fraktur of 1901, with the ligatures that old texts need.",
  category: "typography",
  keywords: ["fraktur", "blackletter", "german", "old print", "one weight"],
  notes: [oneWeight],
  font: {
    family: "UnifrakturMaguntia",
    import: "UnifrakturMaguntia",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/unifrakturmaguntia",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/UnifrakturMaguntia",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 23,
    suits: "inns, certificates and quotations from old prints",
    goesWith: [
      {
        font: "font-old-standard-tt",
        for: "text",
      },
      {
        font: "font-im-fell-english",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010, j. 'mach' wust, with Reserved Font Name UnifrakturMaguntia. Copyright (c) 2009, Peter Wiegel.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/unifrakturmaguntia/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
