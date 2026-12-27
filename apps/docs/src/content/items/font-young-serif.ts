import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-young-serif",
  title: "Young Serif",
  description: "A heavy old-style serif with soft, round b and f, in one weight.",
  category: "typography",
  keywords: ["plantin", "old style", "heavy", "food", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Young Serif",
    import: "Young_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/young-serif",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Young+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 26,
    suits: "restaurants, book covers and headings",
    goesWith: [
      {
        font: "font-karla",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Young Serif Project Authors (https://github.com/noirblancrouge/YoungSerif)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/youngserif/OFL.txt",
  },
} as const satisfies Item;
