import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-chilanka",
  title: "Chilanka",
  description: "The common handwriting of Kerala, thin and round.",
  category: "typography",
  keywords: ["malayalam font", "handwriting", "kerala", "note", "one weight"],
  notes: [noBold],
  font: {
    family: "Chilanka",
    import: "Chilanka",
    variable: "--font-malayalam",
    fallback: "cursive",
    selector: '[lang|="ml"], [lang|="ml"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/chilanka",
    weights: ["400"],
    subsets: ["malayalam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chilanka",
  },
  about: {
    class: "handwriting",
    scripts: ["Malayalam", "Latin"],
    languages: ["ml"],
    latinKb: 17,
    suits: "notes, comics and greetings in Malayalam",
    goesWith: [
      {
        font: "font-manjari",
        for: "text",
      },
      {
        font: "font-noto-sans-malayalam",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Chilanka Project Authors (https://gitlab.com/smc/fonts/chilanka/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chilanka/OFL.txt",
  },
} as const satisfies Item;
