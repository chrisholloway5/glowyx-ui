import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-menbere",
  title: "Menbere",
  description: "A lively Ethiopic sans by an Ethiopian designer, with a matching Latin.",
  category: "typography",
  keywords: ["amharic font", "tigrinya", "brand", "app"],
  font: {
    family: "Menbere",
    import: "Menbere",
    variable: "--font-ethiopic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="am"], [lang|="ti"], [lang|="am"] :is(h1, h2, h3, h4, h5, h6), [lang|="ti"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/menbere",
    subsets: ["ethiopic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Menbere",
  },
  about: {
    class: "sans",
    scripts: ["Ethiopic", "Latin", "Vietnamese"],
    languages: ["am", "ti"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 103,
    suits: "brands, apps and headings in Amharic",
    goesWith: [
      {
        font: "font-noto-sans-ethiopic",
        for: "dense tables",
      },
      {
        font: "font-abyssinica-sil",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2022 The Menbere Project Authors (https://github.com/SorkinType/Menbere/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/menbere/OFL.txt",
  },
} as const satisfies Item;
