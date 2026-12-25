import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-manjari",
  title: "Manjari",
  description: "A Malayalam built of smooth curves with round ends, for text and titles.",
  category: "typography",
  keywords: ["malayalam font", "kerala", "round", "body text"],
  font: {
    family: "Manjari",
    import: "Manjari",
    variable: "--font-malayalam",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ml"], [lang|="ml"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/manjari",
    weights: ["400", "700"],
    subsets: ["malayalam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Manjari",
  },
  about: {
    class: "sans",
    scripts: ["Malayalam", "Latin"],
    languages: ["ml"],
    latinKb: 12,
    suits: "sites, books and titles in Malayalam",
    goesWith: [
      {
        font: "font-noto-serif-malayalam",
        for: "reading",
      },
      {
        font: "font-quicksand",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2018 The Manjari Project Authors (https://github.com/smc/manjari",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/manjari/OFL.txt",
  },
} as const satisfies Item;
