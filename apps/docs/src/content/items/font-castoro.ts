import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-castoro",
  title: "Castoro",
  description: "A Dutch-flavoured serif with the accents that transcribing Sanskrit needs.",
  category: "typography",
  keywords: ["dutch", "sanskrit", "transliteration", "academic"],
  font: {
    family: "Castoro",
    import: "Castoro",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/castoro",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Castoro",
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
    latinKb: 32,
    suits: "academic books and texts on South Asia",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "headings",
      },
      {
        font: "font-mukta",
        for: "Hindi letters",
      },
    ],
    copyright:
      "Copyright 2020 The Castoro Project Authors (https://github.com/TiroTypeworks/Castoro)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/castoro/OFL.txt",
  },
} as const satisfies Item;
