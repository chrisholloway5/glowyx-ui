import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-hebrew",
  title: "Noto Sans Hebrew",
  description: "A plain Hebrew sans for apps, in every weight from thin to black.",
  category: "typography",
  keywords: ["hebrew font", "israel", "rtl"],
  font: {
    family: "Noto Sans Hebrew",
    import: "Noto_Sans_Hebrew",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-hebrew",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Hebrew",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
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
    latinKb: 20,
    suits: "interfaces in Hebrew",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/hebrew)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanshebrew/OFL.txt",
  },
} as const satisfies Item;
