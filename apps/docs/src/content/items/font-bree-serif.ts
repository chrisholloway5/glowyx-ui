import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bree-serif",
  title: "Bree Serif",
  description: "An upright italic with slabs, friendly and round, in one weight.",
  category: "typography",
  keywords: ["upright italic", "friendly", "one weight", "brand"],
  notes: [oneWeight],
  font: {
    family: "Bree Serif",
    import: "Bree_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bree-serif",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bree+Serif",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    latinKb: 10,
    suits: "headings for food, families and schools",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-nunito",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, TypeTogether (www.type-together.com), with Reserved Font Names "Bree" and "Bree Serif"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/breeserif/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
