import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-cherokee",
  title: "Noto Sans Cherokee",
  description: "A sans for Sequoyah's Cherokee syllabary, large and small letters.",
  category: "typography",
  keywords: ["cherokee font", "tsalagi", "syllabary", "noto"],
  font: {
    family: "Noto Sans Cherokee",
    import: "Noto_Sans_Cherokee",
    variable: "--font-cherokee",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="chr"], [lang|="chr"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-cherokee",
    subsets: ["cherokee", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Cherokee",
  },
  about: {
    class: "sans",
    scripts: ["Cherokee", "Latin"],
    languages: ["chr"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 24,
    suits: "texts, lessons and signs in Cherokee",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-serif",
        for: "reading in English",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/cherokee)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanscherokee/OFL.txt",
  },
} as const satisfies Item;
