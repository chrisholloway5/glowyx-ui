import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-allura",
  title: "Allura",
  description: "A clean formal script with plain capitals, legible for its kind.",
  category: "typography",
  keywords: ["formal", "wedding", "clean", "vietnamese", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Allura",
    import: "Allura",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/allura",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Allura",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 27,
    suits: "weddings, menus and packaging",
    goesWith: [
      {
        font: "font-cormorant-garamond",
        for: "text",
      },
      {
        font: "font-montserrat",
        for: "text",
      },
    ],
    copyright: "Copyright 2010 The Allura Project Authors (https://github.com/googlefonts/allura)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/allura/OFL.txt",
  },
} as const satisfies Item;
