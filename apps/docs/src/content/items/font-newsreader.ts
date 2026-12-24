import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-newsreader",
  title: "Newsreader",
  description: "A text serif drawn for news, essays and newsletters read on screens.",
  category: "typography",
  keywords: ["news", "essay", "newsletter", "reading"],
  font: {
    family: "Newsreader",
    import: "Newsreader",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/newsreader",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Newsreader",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 6,
        max: 72,
        default: 16,
      },
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 58,
    suits: "essays, news and newsletters",
    goesWith: [
      {
        font: "font-geist",
        for: "the interface",
      },
      {
        font: "font-hanken-grotesk",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/newsreader/OFL.txt",
  },
} as const satisfies Item;
