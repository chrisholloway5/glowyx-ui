import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-crete-round",
  title: "Crete Round",
  description: "A warm slab with rounded serifs, in one weight and an italic.",
  category: "typography",
  keywords: ["warm", "rounded slab", "one weight", "food"],
  notes: [noBold],
  font: {
    family: "Crete Round",
    import: "Crete_Round",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/crete-round",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Crete+Round",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    italic: true,
    latinKb: 11,
    suits: "food, crafts and quotations",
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
      'Copyright (c) 2011, TypeTogether (www.type-together.com), with Reserved Font Names "Crete" and "Crete Round"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/creteround/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
