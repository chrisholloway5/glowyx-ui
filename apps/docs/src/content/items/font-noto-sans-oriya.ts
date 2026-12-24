import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-oriya",
  title: "Noto Sans Oriya",
  description: "A sans for Odia, the script that Unicode calls Oriya.",
  category: "typography",
  keywords: ["odia font", "oriya", "indic"],
  font: {
    family: "Noto Sans Oriya",
    import: "Noto_Sans_Oriya",
    variable: "--font-oriya",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="or"], [lang|="or"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-oriya",
    subsets: ["oriya", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Oriya",
  },
  about: {
    class: "sans",
    scripts: ["Odia", "Latin"],
    languages: ["or"],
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
    latinKb: 25,
    suits: "interfaces in Odia",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/oriya)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansoriya/OFL.txt",
  },
} as const satisfies Item;
