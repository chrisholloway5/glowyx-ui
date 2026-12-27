import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-caprasimo",
  title: "Caprasimo",
  description: "A soft, fat serif that stands in for Cooper Black at the same widths.",
  category: "typography",
  keywords: ["cooper black alternative", "1970s", "fat serif", "bakery", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Caprasimo",
    import: "Caprasimo",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/caprasimo",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Caprasimo",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 20,
    suits: "bakeries, records and 1970s titles",
    goesWith: [
      {
        font: "font-figtree",
        for: "text",
      },
      {
        font: "font-karla",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Caprasimo Project Authors (https://github.com/docrepair-fonts/caprasimo-fonts).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/caprasimo/OFL.txt",
  },
} as const satisfies Item;
