import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-chewy",
  title: "Chewy",
  description: "Thick, soft letters like chewing gum, for toys and cartoons.",
  category: "typography",
  keywords: ["bubble gum", "cartoon", "kids", "candy", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Chewy",
    import: "Chewy",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/chewy",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Chewy",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 19,
    suits: "sweets, children's parties and stickers",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-varela-round",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/apache/chewy/LICENSE.txt",
  },
} as const satisfies Item;
