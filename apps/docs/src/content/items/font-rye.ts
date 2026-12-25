import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-rye",
  title: "Rye",
  description: "Wood type of the American West, spurs and all, in one weight.",
  category: "typography",
  keywords: ["western", "saloon", "wanted poster", "cowboy", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Rye",
    import: "Rye",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rye",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rye",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 41,
    suits: "saloons, barbecue and wanted posters",
    goesWith: [
      {
        font: "font-rokkitt",
        for: "text",
      },
      {
        font: "font-bitter",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by Sorkin Type Co (www.sorkintype.com), with Reserved Font Name "Rye".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rye/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
