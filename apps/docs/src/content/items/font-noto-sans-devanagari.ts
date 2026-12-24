import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-devanagari",
  title: "Noto Sans Devanagari",
  description: "A sans for interfaces in Hindi, Marathi, Nepali and Sanskrit.",
  category: "typography",
  keywords: ["hindi font", "marathi", "nepali", "indic"],
  font: {
    family: "Noto Sans Devanagari",
    import: "Noto_Sans_Devanagari",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="sa"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6), [lang|="sa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-devanagari",
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Devanagari",
  },
  about: {
    class: "sans",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne", "sa"],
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
    latinKb: 24,
    suits: "interfaces in Hindi, Marathi and Nepali",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/devanagari)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansdevanagari/OFL.txt",
  },
} as const satisfies Item;
