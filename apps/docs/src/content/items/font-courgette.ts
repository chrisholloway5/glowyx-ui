import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-courgette",
  title: "Courgette",
  description: "A brushy italic with little contrast, readable even in small headings.",
  category: "typography",
  keywords: ["brush italic", "low contrast", "food", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Courgette",
    import: "Courgette",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/courgette",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Courgette",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 24,
    suits: "food, blogs and small headings",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-lora",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012 by Sorkin Type Co (www.sorkintype.com), with Reserved Font Name "Courgette".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/courgette/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
