import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-ballet",
  title: "Ballet",
  description: "Spencerian handwriting with huge looping capitals, for initials and names.",
  category: "typography",
  keywords: ["spencerian", "copperplate", "initials", "loops", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Ballet",
    import: "Ballet",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/ballet",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Ballet",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 20,
    suits: "initials, monograms and invitations",
    goesWith: [
      {
        font: "font-cormorant-garamond",
        for: "text",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Ballet Project Authors (https://github.com/Omnibus-Type/Ballet)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ballet/OFL.txt",
  },
} as const satisfies Item;
