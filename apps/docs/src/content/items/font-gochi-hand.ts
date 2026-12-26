import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gochi-hand",
  title: "Gochi Hand",
  description: "A teenager's thick, rounded felt-pen writing.",
  category: "typography",
  keywords: ["teenager", "felt pen", "school", "casual", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Gochi Hand",
    import: "Gochi_Hand",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/gochi-hand",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gochi+Hand",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 20,
    suits: "school pages, comics and stickers",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-quicksand",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Juan Pablo del Peral (juandelperal@htfonts.com), with Reserved Font Names "Gochi" and "Gochi Hand"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gochihand/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
