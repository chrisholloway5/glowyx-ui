import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-signika",
  title: "Signika",
  description: "A soft sans made for wayfinding, still clear from far away.",
  category: "typography",
  keywords: ["wayfinding", "signage", "museum", "map"],
  font: {
    family: "Signika",
    import: "Signika",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/signika",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Signika",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "GRAD",
        min: -30,
        max: 0,
        default: 0,
      },
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "grad.css",
    latinKb: 41,
    suits: "maps, museums and labels read from a distance",
    goesWith: [
      {
        font: "font-open-sans",
        for: "long texts",
      },
      {
        font: "font-bitter",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2018 The Signika Project Authors (https://github.com/googlefonts/Signika).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/signika/OFL.txt",
  },
} as const satisfies Item;
