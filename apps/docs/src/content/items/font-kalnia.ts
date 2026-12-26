import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kalnia",
  title: "Kalnia",
  description: "A wide Victorian serif with thin joints and ball-shaped endings.",
  category: "typography",
  keywords: ["victorian", "wide serif", "high contrast", "theatre"],
  font: {
    family: "Kalnia",
    import: "Kalnia",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/kalnia",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kalnia",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wdth",
        min: 100,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 26,
    suits: "theatre, perfume and wide headlines",
    goesWith: [
      {
        font: "font-mulish",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Kalnia Project Authors (https://github.com/fridamedrano/Kalnia-Typeface.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kalnia/OFL.txt",
  },
} as const satisfies Item;
