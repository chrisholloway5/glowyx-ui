import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-great-vibes",
  title: "Great Vibes",
  description: "A flowing formal script with large capitals, for weddings and certificates.",
  category: "typography",
  keywords: ["calligraphy", "wedding", "cursive", "signature", "certificate"],
  notes: [oneWeight],
  font: {
    family: "Great Vibes",
    import: "Great_Vibes",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/great-vibes",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Great+Vibes",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 43,
    suits: "weddings, certificates and signatures",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015 The Great Vibes Pro Project Authors (https://github.com/googlefonts/great-vibes)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/greatvibes/OFL.txt",
  },
} as const satisfies Item;
