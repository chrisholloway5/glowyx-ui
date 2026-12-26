import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-rokkitt",
  title: "Rokkitt",
  description: "A slab after the geometric Egyptians of the last century, small on the line.",
  category: "typography",
  keywords: ["rockwell alternative", "egyptian", "poster", "1930s"],
  font: {
    family: "Rokkitt",
    import: "Rokkitt",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/rokkitt",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rokkitt",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 29,
    suits: "posters, headings and craft shops",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Rokkit Project Authors (https://github.com/googlefonts/RokkittFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rokkitt/OFL.txt",
  },
} as const satisfies Item;
