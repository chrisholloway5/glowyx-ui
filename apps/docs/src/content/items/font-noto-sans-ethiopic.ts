import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-ethiopic",
  title: "Noto Sans Ethiopic",
  description: "A sans for the Ethiopic script, as Amharic and Tigrinya use it.",
  category: "typography",
  keywords: ["amharic font", "tigrinya", "ethiopia", "eritrea", "geez"],
  font: {
    family: "Noto Sans Ethiopic",
    import: "Noto_Sans_Ethiopic",
    variable: "--font-ethiopic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="am"], [lang|="ti"], [lang|="am"] :is(h1, h2, h3, h4, h5, h6), [lang|="ti"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-ethiopic",
    subsets: ["ethiopic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Ethiopic",
  },
  about: {
    class: "sans",
    scripts: ["Ethiopic", "Latin"],
    languages: ["am", "ti"],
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
    latinKb: 31,
    suits: "interfaces in Amharic and Tigrinya",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/ethiopic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansethiopic/OFL.txt",
  },
} as const satisfies Item;
