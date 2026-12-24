import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-shantell-sans",
  title: "Shantell Sans",
  description: "A marker hand whose bounce and looseness you can set.",
  category: "typography",
  keywords: ["handwritten", "comic", "marker", "playful"],
  font: {
    family: "Shantell Sans",
    import: "Shantell_Sans",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/shantell-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Shantell+Sans",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "BNCE",
        min: -100,
        max: 100,
        default: 0,
      },
      {
        tag: "INFM",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "SPAC",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "full.css",
    italic: true,
    latinKb: 79,
    suits: "comics, notes, learning and captions",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Shantell Sans Project Authors (https://github.com/arrowtype/shantell-sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/shantellsans/OFL.txt",
  },
} as const satisfies Item;
