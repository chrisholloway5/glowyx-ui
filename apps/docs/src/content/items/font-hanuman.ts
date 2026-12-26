import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hanuman",
  title: "Hanuman",
  description: "A Khmer text face made to stand beside a Latin serif, in nine weights.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "book", "body text"],
  font: {
    family: "Hanuman",
    import: "Hanuman",
    variable: "--font-khmer",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/hanuman",
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hanuman",
  },
  about: {
    class: "serif",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 17,
    suits: "books and long texts in Khmer",
    goesWith: [
      {
        font: "font-moul",
        for: "headings",
      },
      {
        font: "font-kantumruy-pro",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2019 The Hanuman Project Authors (https://github.com/danhhong/Hanuman)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hanuman/OFL.txt",
  },
} as const satisfies Item;
