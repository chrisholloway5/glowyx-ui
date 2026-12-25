import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playwrite-de-grund",
  title: "Playwrite DE Grund",
  description: "The unjoined school hand that many German children learn first.",
  category: "typography",
  keywords: ["german", "grundschrift", "school", "learning to write"],
  font: {
    family: "Playwrite DE Grund",
    import: "Playwrite_DE_Grund",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playwrite-de-grund",
    subsets: [],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playwrite+DE+Grund",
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
    latinKb: 23,
    suits: "German primers and writing exercises",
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
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playwritedegrund/OFL.txt",
  },
} as const satisfies Item;
