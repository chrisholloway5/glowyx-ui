import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-josefin-slab",
  title: "Josefin Slab",
  description: "The slab sister of Josefin Sans, after the geometric type of the 1930s.",
  category: "typography",
  keywords: ["1930s", "thin", "geometric slab", "typewriter"],
  font: {
    family: "Josefin Slab",
    import: "Josefin_Slab",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/josefin-slab",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Josefin+Slab",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 20,
    suits: "invitations, menus and light headings",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-lato",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Josefin Slab Project Authors (https://github.com/googlefonts/josefinslab/) Copyright (c) 2010, Santiago Orozco (hi@typemade.mx), with Reserved Font Name Josefin.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/josefinslab/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
