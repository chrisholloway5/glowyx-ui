import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-manrope",
  title: "Manrope",
  description:
    "A sans between geometric and classic, with clear figures for finance and dashboards.",
  category: "typography",
  keywords: ["finance", "numbers", "fintech", "dashboard"],
  font: {
    family: "Manrope",
    import: "Manrope",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/manrope",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Manrope",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 25,
    suits: "finance, dashboards and product pages",
    goesWith: [
      {
        font: "font-literata",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2018 The Manrope Project Authors (https://github.com/googlefonts/manrope)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt",
  },
} as const satisfies Item;
