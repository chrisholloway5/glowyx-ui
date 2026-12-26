import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-architects-daughter",
  title: "Architects Daughter",
  description: "The squared letters that architects write on their drawings.",
  category: "typography",
  keywords: ["architect", "blueprint", "sketch", "technical", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Architects Daughter",
    import: "Architects_Daughter",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/architects-daughter",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Architects+Daughter",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "plans, sketches and annotated drawings",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-dosis",
        for: "labels",
      },
    ],
    copyright: "Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/architectsdaughter/OFL.txt",
  },
} as const satisfies Item;
