import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-indie-flower",
  title: "Indie Flower",
  description: "A round, carefree hand with bubbly edges, for diaries and craft shops.",
  category: "typography",
  keywords: ["diary", "bubbly", "craft", "casual", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Indie Flower",
    import: "Indie_Flower",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/indie-flower",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Indie+Flower",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 25,
    suits: "diaries, crafts and greeting cards",
    goesWith: [
      {
        font: "font-quicksand",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright 2010 The Indie Flower Authors (kimberlygeswein.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/indieflower/OFL.txt",
  },
} as const satisfies Item;
