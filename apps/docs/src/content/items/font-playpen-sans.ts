import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playpen-sans",
  title: "Playpen Sans",
  description: "A school hand that shuffles seven shapes of each letter, as real writing does.",
  category: "typography",
  keywords: ["school", "kids", "emoji", "cyrillic", "greek", "variable"],
  font: {
    family: "Playpen Sans",
    import: "Playpen_Sans",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playpen-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playpen+Sans",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 196,
    suits: "schools, children's apps and friendly notes",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-lexend",
        for: "instructions",
      },
    ],
    copyright:
      "Copyright 2023 The Playpen Sans Project Authors (https://github.com/TypeTogether/Playpen-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playpensans/OFL.txt",
  },
} as const satisfies Item;
