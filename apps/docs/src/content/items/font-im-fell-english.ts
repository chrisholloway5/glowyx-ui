import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-im-fell-english",
  title: "IM Fell English",
  description: "A 17th-century Oxford type, with the ink spread of its printed pages kept.",
  category: "typography",
  keywords: ["antique", "oxford", "old book", "pirate", "one weight"],
  notes: [noBold],
  font: {
    family: "IM Fell English",
    import: "IM_Fell_English",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/im-fell-english",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IM+Fell+English",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 54,
    suits: "old maps, fairy tales and theatre bills",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
      {
        font: "font-crimson-pro",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, Igino Marini (mail@iginomarini.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/imfellenglish/OFL.txt",
  },
} as const satisfies Item;
