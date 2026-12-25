import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-arima",
  title: "Arima",
  description: "Soft-edged calligraphic letters for Tamil, Malayalam, Greek and Latin.",
  category: "typography",
  keywords: ["tamil font", "malayalam", "greek", "calligraphic", "soft"],
  font: {
    family: "Arima",
    import: "Arima",
    variable: "--font-tamil",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/arima",
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Arima",
  },
  about: {
    class: "display",
    scripts: ["Tamil", "Greek", "Latin", "Malayalam", "Vietnamese"],
    languages: ["ta"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 30,
    suits: "poems, food and wellness in Tamil or Greek",
    goesWith: [
      {
        font: "font-catamaran",
        for: "text",
      },
      {
        font: "font-hind-madurai",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Arima Project Authors (https://github.com/NDISCOVER/Arima-Font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/arima/OFL.txt",
  },
} as const satisfies Item;
