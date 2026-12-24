import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-libre-baskerville",
  title: "Libre Baskerville",
  description: "A wide Baskerville made for body text, for law, universities and letters.",
  category: "typography",
  keywords: ["baskerville", "law", "university", "body text"],
  font: {
    family: "Libre Baskerville",
    import: "Libre_Baskerville",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/libre-baskerville",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Baskerville",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 33,
    suits: "law, universities and formal letters",
    goesWith: [
      {
        font: "font-public-sans",
        for: "forms",
      },
    ],
    copyright:
      "Copyright 2012 The Libre Baskerville Project Authors (https://github.com/impallari/Libre-Baskerville) with Reserved Font Name Libre Baskerville.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/librebaskerville/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
