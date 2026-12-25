import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-grenze-gotisch",
  title: "Grenze Gotisch",
  description: "A blackletter crossed with a roman, readable and in nine weights.",
  category: "typography",
  keywords: ["blackletter", "gothic", "fraktur", "beer", "metal"],
  font: {
    family: "Grenze Gotisch",
    import: "Grenze_Gotisch",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/grenze-gotisch",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Grenze+Gotisch",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 42,
    suits: "beer labels, music and medieval games",
    goesWith: [
      {
        font: "font-alegreya",
        for: "text",
      },
      {
        font: "font-faustina",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Grenze Gotisch Project Authors (https://github.com/Omnibus-Type/Grenze-Gotisch)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/grenzegotisch/OFL.txt",
  },
} as const satisfies Item;
