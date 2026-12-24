import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-gujarati",
  title: "Noto Sans Gujarati",
  description: "An even sans for Gujarati, in apps, shops and forms.",
  category: "typography",
  keywords: ["gujarati font", "indic", "india"],
  font: {
    family: "Noto Sans Gujarati",
    import: "Noto_Sans_Gujarati",
    variable: "--font-gujarati",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="gu"], [lang|="gu"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-gujarati",
    subsets: ["gujarati", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Gujarati",
  },
  about: {
    class: "sans",
    scripts: ["Gujarati", "Latin"],
    languages: ["gu"],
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
    suits: "interfaces in Gujarati",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/gujarati)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansgujarati/OFL.txt",
  },
} as const satisfies Item;
