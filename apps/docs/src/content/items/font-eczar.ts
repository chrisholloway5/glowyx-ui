import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-eczar",
  title: "Eczar",
  description: "A dark, vigorous serif for Latin, Greek and Devanagari side by side.",
  category: "typography",
  keywords: ["devanagari", "marathi", "hindi", "greek", "bilingual"],
  font: {
    family: "Eczar",
    import: "Eczar",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/eczar",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Eczar",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Devanagari", "Greek"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 25,
    suits: "texts that mix Hindi or Marathi with English",
    goesWith: [
      {
        font: "font-mukta",
        for: "the interface",
      },
      {
        font: "font-work-sans",
        for: "captions",
      },
    ],
    copyright: "Copyright 2014 The Eczar Project Authors (https://github.com/rosettatype/eczar)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/eczar/OFL.txt",
  },
} as const satisfies Item;
