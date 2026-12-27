import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-patrick-hand",
  title: "Patrick Hand",
  description: "A designer's tidy handwriting, upright and easy to read in full sentences.",
  category: "typography",
  keywords: ["tidy", "note", "kids", "recipe", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Patrick Hand",
    import: "Patrick_Hand",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/patrick-hand",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Patrick+Hand",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 24,
    suits: "recipes, notes and hints in an app",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010-2012 Patrick Wagesreiter (mail@patrickwagesreiter.at)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/patrickhand/OFL.txt",
  },
} as const satisfies Item;
