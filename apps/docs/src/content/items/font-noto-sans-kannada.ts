import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-kannada",
  title: "Noto Sans Kannada",
  description: "A sans for Kannada text and controls, normal or narrow.",
  category: "typography",
  keywords: ["kannada font", "indic", "india"],
  font: {
    family: "Noto Sans Kannada",
    import: "Noto_Sans_Kannada",
    variable: "--font-kannada",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="kn"], [lang|="kn"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-kannada",
    subsets: ["kannada", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Kannada",
  },
  about: {
    class: "sans",
    scripts: ["Kannada", "Latin"],
    languages: ["kn"],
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
    latinKb: 27,
    suits: "interfaces in Kannada",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/kannada)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanskannada/OFL.txt",
  },
} as const satisfies Item;
