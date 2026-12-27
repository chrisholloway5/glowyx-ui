import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-patua-one",
  title: "Patua One",
  description: "A dark slab with curved serifs, for headings that stay soft.",
  category: "typography",
  keywords: ["soft slab", "one weight", "bold", "headings"],
  notes: [oneWeight],
  font: {
    family: "Patua One",
    import: "Patua_One",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/patua-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Patua+One",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "headings, badges and buttons",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-cabin",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by LatinoType Limitada (luciano@latinotype.com), with Reserved Font Names "Patua One"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/patuaone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
