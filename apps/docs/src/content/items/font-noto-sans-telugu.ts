import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-telugu",
  title: "Noto Sans Telugu",
  description: "A sans for Telugu interfaces, from light labels to black headlines.",
  category: "typography",
  keywords: ["telugu font", "indic", "india"],
  font: {
    family: "Noto Sans Telugu",
    import: "Noto_Sans_Telugu",
    variable: "--font-telugu",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-telugu",
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Telugu",
  },
  about: {
    class: "sans",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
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
    suits: "interfaces in Telugu",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/telugu)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanstelugu/OFL.txt",
  },
} as const satisfies Item;
