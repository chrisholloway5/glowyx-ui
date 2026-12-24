import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-bodoni-moda",
  title: "Bodoni Moda",
  description: "Hairlines against strong stems, for fashion titles at very large sizes.",
  category: "typography",
  keywords: ["bodoni", "didone", "fashion", "luxury", "vogue"],
  font: {
    family: "Bodoni Moda",
    import: "Bodoni_Moda",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/bodoni-moda",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bodoni+Moda",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    axes: [
      {
        tag: "opsz",
        min: 6,
        max: 96,
        default: 11,
      },
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 25,
    suits: "fashion, perfume and very large titles",
    goesWith: [
      {
        font: "font-montserrat",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Bodoni Moda Project Authors (https://github.com/indestructible-type/Bodoni)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bodonimoda/OFL.txt",
  },
} as const satisfies Item;
