import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playwrite-fr-trad",
  title: "Playwrite FR Trad",
  description: "The upright joined hand of French primary schools, loops included.",
  category: "typography",
  keywords: ["french", "cursive", "school", "learning to write"],
  font: {
    family: "Playwrite FR Trad",
    import: "Playwrite_FR_Trad",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playwrite-fr-trad",
    subsets: [],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playwrite+FR+Trad",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 400,
        default: 400,
      },
    ],
    latinKb: 56,
    suits: "French exercise books and school shops",
    goesWith: [
      {
        font: "font-andika",
        for: "instructions",
      },
      {
        font: "font-lexend",
        for: "instructions",
      },
    ],
    copyright:
      "Copyright 2023 The Playwrite Project Authors (https://github.com/TypeTogether/Playwrite)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playwritefrtrad/OFL.txt",
  },
} as const satisfies Item;
