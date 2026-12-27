import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-bona-nova",
  title: "Bona Nova",
  description: "A cursive roman by the man who drew Poland's banknotes.",
  category: "typography",
  keywords: ["polish", "banknote", "calligraphic", "hebrew", "greek"],
  font: {
    family: "Bona Nova",
    import: "Bona_Nova",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/bona-nova",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bona+Nova",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    italic: true,
    latinKb: 26,
    suits: "invitations, poems and book titles",
    goesWith: [
      {
        font: "font-lato",
        for: "captions",
      },
      {
        font: "font-raleway",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2020 The Bona Nova Project Authors (https://github.com/kosmynkab/Brygada-1918)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bonanova/OFL.txt",
  },
} as const satisfies Item;
