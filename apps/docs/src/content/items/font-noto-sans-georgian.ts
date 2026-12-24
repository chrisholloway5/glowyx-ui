import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-georgian",
  title: "Noto Sans Georgian",
  description: "A sans for Georgian, from body text to heavy titles.",
  category: "typography",
  keywords: ["georgian font", "georgia", "mkhedruli"],
  font: {
    family: "Noto Sans Georgian",
    import: "Noto_Sans_Georgian",
    variable: "--font-georgian",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ka"], [lang|="ka"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-georgian",
    subsets: ["georgian", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Georgian",
  },
  about: {
    class: "sans",
    scripts: ["Georgian", "Latin"],
    languages: ["ka"],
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
    suits: "interfaces in Georgian",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/georgian)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansgeorgian/OFL.txt",
  },
} as const satisfies Item;
