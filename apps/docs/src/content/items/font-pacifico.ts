import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pacifico",
  title: "Pacifico",
  description: "A round brush script with a holiday mood, for names and short signs.",
  category: "typography",
  keywords: ["brush script", "surf", "cursive", "logo"],
  notes: [oneWeight],
  font: {
    family: "Pacifico",
    import: "Pacifico",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/pacifico",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pacifico",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 32,
    suits: "cafes, surf and short names",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2018 The Pacifico Project Authors (https://github.com/googlefonts/Pacifico)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pacifico/OFL.txt",
  },
} as const satisfies Item;
