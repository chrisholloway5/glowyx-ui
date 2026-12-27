import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-reenie-beanie",
  title: "Reenie Beanie",
  description: "A loose ballpoint scribble, as on a sticky note.",
  category: "typography",
  keywords: ["ballpoint", "scribble", "sticky note", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Reenie Beanie",
    import: "Reenie_Beanie",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/reenie-beanie",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Reenie+Beanie",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 29,
    suits: "sticky notes, margins and quick remarks",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-inter",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, James Grieshaber (james@typeco.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/reeniebeanie/OFL.txt",
  },
} as const satisfies Item;
