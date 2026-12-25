import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-sorts-mill-goudy",
  title: "Sorts Mill Goudy",
  description: "A revival of Goudy Oldstyle, soft and slightly irregular, in one weight.",
  category: "typography",
  keywords: ["goudy", "american", "book", "poetry", "one weight"],
  notes: [noBold],
  font: {
    family: "Sorts Mill Goudy",
    import: "Sorts_Mill_Goudy",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/sorts-mill-goudy",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sorts+Mill+Goudy",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 22,
    suits: "poetry, wine lists and small books",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-josefin-sans",
        for: "headings",
      },
    ],
    copyright: "Copyright (c) 2010, Barry Schwartz (chemoelectric@chemoelectric.org)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sortsmillgoudy/OFL.txt",
  },
} as const satisfies Item;
