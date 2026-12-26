import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playwrite-gb-s",
  title: "Playwrite GB S",
  description: "A slanted English school hand that joins only some of its letters.",
  category: "typography",
  keywords: ["english", "british", "school", "learning to write"],
  font: {
    family: "Playwrite GB S",
    import: "Playwrite_GB_S",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playwrite-gb-s",
    subsets: [],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playwrite+GB+S",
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
    italic: true,
    latinKb: 33,
    suits: "English exercise sheets and primary schools",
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
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playwritegbs/OFL.txt",
  },
} as const satisfies Item;
