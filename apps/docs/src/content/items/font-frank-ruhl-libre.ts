import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-frank-ruhl-libre",
  title: "Frank Ruhl Libre",
  description: "The classic face of Hebrew books and newspapers, now in many weights.",
  category: "typography",
  keywords: ["hebrew font", "book", "newspaper", "rtl"],
  font: {
    family: "Frank Ruhl Libre",
    import: "Frank_Ruhl_Libre",
    variable: "--font-hebrew",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/frank-ruhl-libre",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Frank+Ruhl+Libre",
  },
  about: {
    class: "serif",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 44,
    suits: "reading and news in Hebrew",
    goesWith: [
      {
        font: "font-heebo",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2015 The Frank Ruhl Libre Project Authors (https://github.com/fontef/frankruhllibre)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/frankruhllibre/OFL.txt",
  },
} as const satisfies Item;
