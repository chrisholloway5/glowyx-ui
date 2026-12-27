import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-covered-by-your-grace",
  title: "Covered By Your Grace",
  description: "A teacher's narrow marker hand, tall and a little hurried.",
  category: "typography",
  keywords: ["marker", "teacher", "whiteboard", "narrow", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Covered By Your Grace",
    import: "Covered_By_Your_Grace",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/covered-by-your-grace",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Covered+By+Your+Grace",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 16,
    suits: "whiteboards, quotes and photo captions",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/coveredbyyourgrace/OFL.txt",
  },
} as const satisfies Item;
