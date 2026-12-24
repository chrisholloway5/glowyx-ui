import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-khmer",
  title: "Noto Sans Khmer",
  description: "A sans for Khmer, the script of Cambodia, for controls and running text.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "cambodian"],
  font: {
    family: "Noto Sans Khmer",
    import: "Noto_Sans_Khmer",
    variable: "--font-khmer",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-khmer",
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Khmer",
  },
  about: {
    class: "sans",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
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
    latinKb: 26,
    suits: "interfaces in Khmer",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/khmer)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanskhmer/OFL.txt",
  },
} as const satisfies Item;
