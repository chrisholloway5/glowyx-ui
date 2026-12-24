import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-sinhala",
  title: "Noto Sans Sinhala",
  description: "A sans for Sinhala, to stand beside Tamil and English in Sri Lanka.",
  category: "typography",
  keywords: ["sinhala font", "sri lanka", "sinhalese"],
  font: {
    family: "Noto Sans Sinhala",
    import: "Noto_Sans_Sinhala",
    variable: "--font-sinhala",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="si"], [lang|="si"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-sinhala",
    subsets: ["sinhala", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Sinhala",
  },
  about: {
    class: "sans",
    scripts: ["Sinhala", "Latin"],
    languages: ["si"],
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
    latinKb: 30,
    suits: "interfaces in Sinhala",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/sinhala)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanssinhala/OFL.txt",
  },
} as const satisfies Item;
