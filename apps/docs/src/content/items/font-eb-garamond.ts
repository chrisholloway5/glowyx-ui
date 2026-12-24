import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-eb-garamond",
  title: "EB Garamond",
  description: "A revival of Garamond's 16th-century book face, with rich small details.",
  category: "typography",
  keywords: ["garamond", "book", "poems", "academic", "greek"],
  font: {
    family: "EB Garamond",
    import: "EB_Garamond",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/eb-garamond",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/EB+Garamond",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 44,
    suits: "books, poems and academic texts, also in Greek",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ebgaramond/OFL.txt",
  },
} as const satisfies Item;
