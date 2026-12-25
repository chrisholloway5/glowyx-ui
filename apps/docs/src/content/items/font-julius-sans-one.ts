import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-julius-sans-one",
  title: "Julius Sans One",
  description: "Thin, wide capitals with flared ends and a sweeping Q.",
  category: "typography",
  keywords: ["capitals", "elegant", "thin", "jewellery", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Julius Sans One",
    import: "Julius_Sans_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/julius-sans-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Julius+Sans+One",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    latinKb: 16,
    suits: "jewellery, architects and wordmarks",
    goesWith: [
      {
        font: "font-raleway",
        for: "text",
      },
      {
        font: "font-lato",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2012, LatinoType (luciano@latinotype.com), with Reserved Font Names 'Julius'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/juliussansone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
