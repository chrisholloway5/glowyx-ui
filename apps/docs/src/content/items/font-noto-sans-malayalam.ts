import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-malayalam",
  title: "Noto Sans Malayalam",
  description: "A sans for the rounded letters of Malayalam, for interfaces and labels.",
  category: "typography",
  keywords: ["malayalam font", "kerala", "indic"],
  font: {
    family: "Noto Sans Malayalam",
    import: "Noto_Sans_Malayalam",
    variable: "--font-malayalam",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ml"], [lang|="ml"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-malayalam",
    subsets: ["malayalam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Malayalam",
  },
  about: {
    class: "sans",
    scripts: ["Malayalam", "Latin"],
    languages: ["ml"],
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
    latinKb: 32,
    suits: "interfaces in Malayalam",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/malayalam)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansmalayalam/OFL.txt",
  },
} as const satisfies Item;
