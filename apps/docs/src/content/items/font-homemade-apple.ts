import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-homemade-apple",
  title: "Homemade Apple",
  description: "An old-fashioned joined pen hand, slanting and slightly shaky.",
  category: "typography",
  keywords: ["pen", "letter", "recipe", "vintage", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Homemade Apple",
    import: "Homemade_Apple",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/homemade-apple",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Homemade+Apple",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 48,
    suits: "recipe cards, old letters and signatures",
    goesWith: [
      {
        font: "font-lora",
        for: "text",
      },
      {
        font: "font-libre-baskerville",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010 by Font Diner, Inc. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/apache/homemadeapple/LICENSE.txt",
  },
} as const satisfies Item;
