import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-commissioner",
  title: "Commissioner",
  description: "A low-contrast sans whose straight strokes can flare out along an axis.",
  category: "typography",
  keywords: ["flared sans", "humanist sans", "greek", "cyrillic"],
  font: {
    family: "Commissioner",
    import: "Commissioner",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/commissioner",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Commissioner",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "FLAR",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "VOLM",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "slnt",
        min: -12,
        max: 0,
        default: 0,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 37,
    suits: "brands that want one family with several voices, also in Greek",
    goesWith: [
      {
        font: "font-literata",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2019 The Commissioner Project Authors (https://github.com/kosbarts/Commissioner)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/commissioner/OFL.txt",
  },
} as const satisfies Item;
