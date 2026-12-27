import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-battambang",
  title: "Battambang",
  description: "An upright Khmer text face after a font that Cambodia used in the 1990s.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "body text", "news"],
  font: {
    family: "Battambang",
    import: "Battambang",
    variable: "--font-khmer",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/battambang",
    weights: ["400", "700"],
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Battambang",
  },
  about: {
    class: "serif",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
    latinKb: 11,
    suits: "articles, news and forms in Khmer",
    goesWith: [
      {
        font: "font-moul",
        for: "headings",
      },
      {
        font: "font-koulen",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2019 The Battambang Project Authors (https://github.com/danhhong/Battambang)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/battambang/OFL.txt",
  },
} as const satisfies Item;
