import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-imbue",
  title: "Imbue",
  description: "A tall, condensed didone whose hairlines thin out as it grows.",
  category: "typography",
  keywords: ["condensed didone", "elegant", "magazine", "optical size"],
  font: {
    family: "Imbue",
    import: "Imbue",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/imbue",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Imbue",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 10,
        max: 100,
        default: 10,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    latinKb: 28,
    suits: "magazine covers, wine and tall titles",
    goesWith: [
      {
        font: "font-montserrat",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Imbue Project Authors (https://github.com/Etcetera-Type-Co/Imbue)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/imbue/OFL.txt",
  },
} as const satisfies Item;
