import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-caveat",
  title: "Caveat",
  description: "Quick handwriting for notes, arrows and remarks beside a picture.",
  category: "typography",
  keywords: ["handwritten", "notes", "annotation", "script"],
  font: {
    family: "Caveat",
    import: "Caveat",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/caveat",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Caveat",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 73,
    suits: "notes, arrows and remarks on pictures",
    goesWith: [
      {
        font: "font-inter",
        for: "all other text",
      },
    ],
    copyright: "Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/caveat/OFL.txt",
  },
} as const satisfies Item;
