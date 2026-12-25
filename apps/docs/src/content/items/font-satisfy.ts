import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-satisfy",
  title: "Satisfy",
  description: "A round brush script with loose joints, for names and short lines.",
  category: "typography",
  keywords: ["brush", "casual", "beauty", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Satisfy",
    import: "Satisfy",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/satisfy",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Satisfy",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 22,
    suits: "beauty salons, names and short lines",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2011 by Font Diner, Inc. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/apache/satisfy/LICENSE.txt",
  },
} as const satisfies Item;
