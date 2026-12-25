import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bad-script",
  title: "Bad Script",
  description: "A light, neat everyday hand for Latin and Cyrillic, drawn on a tablet.",
  category: "typography",
  keywords: ["cyrillic", "russian", "neat", "tablet", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Bad Script",
    import: "Bad_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bad-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bad+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 34,
    suits: "Russian notes, diaries and captions",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-pt-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Bad Script Project Authors (https://github.com/alexeiva/badscript)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/badscript/OFL.txt",
  },
} as const satisfies Item;
