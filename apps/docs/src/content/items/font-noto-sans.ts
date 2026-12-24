import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans",
  title: "Noto Sans",
  description: "An even sans for sites in many languages, with a sister font for most scripts.",
  category: "typography",
  keywords: ["multilingual font", "international", "greek", "cyrillic", "hindi"],
  font: {
    family: "Noto Sans",
    import: "Noto_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/noto-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Devanagari", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 62.5,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 36,
    suits: "sites in many languages",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "reading",
      },
      {
        font: "font-noto-sans-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosans/OFL.txt",
  },
} as const satisfies Item;
