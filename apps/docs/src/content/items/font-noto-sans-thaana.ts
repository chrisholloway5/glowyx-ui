import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-thaana",
  title: "Noto Sans Thaana",
  description: "A sans for Dhivehi, the language of the Maldives, written from the right.",
  category: "typography",
  keywords: ["dhivehi font", "maldives", "thaana", "noto", "rtl"],
  font: {
    family: "Noto Sans Thaana",
    import: "Noto_Sans_Thaana",
    variable: "--font-thaana",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="dv"], [lang|="dv"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-thaana",
    subsets: ["thaana", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Thaana",
  },
  about: {
    class: "sans",
    scripts: ["Thaana", "Latin"],
    languages: ["dv"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 31,
    suits: "sites and apps in Dhivehi",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-arabic",
        for: "Arabic beside it",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thaana)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansthaana/OFL.txt",
  },
} as const satisfies Item;
