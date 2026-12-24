import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-instrument-sans",
  title: "Instrument Sans",
  description: "A sharp, slightly playful sans that can also be set narrow.",
  category: "typography",
  keywords: ["brand page", "editorial", "condensed", "product site"],
  font: {
    family: "Instrument Sans",
    import: "Instrument_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/instrument-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Instrument+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 29,
    suits: "brand pages and editorial product sites",
    goesWith: [
      {
        font: "font-instrument-serif",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/instrumentsans/OFL.txt",
  },
} as const satisfies Item;
