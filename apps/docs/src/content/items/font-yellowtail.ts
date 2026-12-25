import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-yellowtail",
  title: "Yellowtail",
  description: "A flat-brush sign script of the 1930s, half joined and half not.",
  category: "typography",
  keywords: ["sign painter", "1930s", "flat brush", "baseball", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Yellowtail",
    import: "Yellowtail",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/yellowtail",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Yellowtail",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 18,
    suits: "garages, burgers and vintage signs",
    goesWith: [
      {
        font: "font-oswald",
        for: "second lines",
      },
      {
        font: "font-roboto-slab",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html",
    licenceText: "https://github.com/google/fonts/blob/main/apache/yellowtail/LICENSE.txt",
  },
} as const satisfies Item;
