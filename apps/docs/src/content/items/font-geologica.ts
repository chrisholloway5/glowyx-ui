import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-geologica",
  title: "Geologica",
  description: "A wide, open sans whose terminals can be set sharper or slanted by axes.",
  category: "typography",
  keywords: ["sharpness axis", "wide sans", "cyrillic", "greek"],
  font: {
    family: "Geologica",
    import: "Geologica",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/geologica",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Geologica",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "CRSV",
        min: 0,
        max: 1,
        default: 0,
      },
      {
        tag: "SHRP",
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
    latinKb: 24,
    suits: "headings and texts in Latin, Greek and Cyrillic",
    goesWith: [
      {
        font: "font-literata",
        for: "reading",
      },
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2020 The Geologisk Project Authors (https://github.com/monokromskriftforlag/geologisk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/geologica/OFL.txt",
  },
} as const satisfies Item;
