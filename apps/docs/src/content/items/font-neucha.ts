import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-neucha",
  title: "Neucha",
  description: "A quick Cyrillic and Latin hand, narrow and easy to read.",
  category: "typography",
  keywords: ["cyrillic", "russian", "casual", "note", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Neucha",
    import: "Neucha",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/neucha",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Neucha",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 25,
    suits: "Russian notes, comics and small cafes",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-nunito",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2008-2010 by Jovanny Lemonad (http://www.jovanny.ru)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/neucha/OFL.txt",
  },
} as const satisfies Item;
