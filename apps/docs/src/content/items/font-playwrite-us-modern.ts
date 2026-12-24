import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playwrite-us-modern",
  title: "Playwrite US Modern",
  description: "A joined school hand as taught in the US, for writing exercises.",
  category: "typography",
  keywords: ["cursive", "school", "handwriting practice", "primary school"],
  font: {
    family: "Playwrite US Modern",
    import: "Playwrite_US_Modern",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playwrite-us-modern",
    subsets: [],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playwrite+US+Modern",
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
    latinKb: 45,
    suits: "learning to write and exercise sheets",
    goesWith: [
      {
        font: "font-lexend",
        for: "instructions",
      },
    ],
    copyright:
      "Copyright 2023 The Playwrite Project Authors (https://github.com/TypeTogether/Playwrite)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playwriteusmodern/OFL.txt",
  },
} as const satisfies Item;
