import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-thai",
  title: "Noto Serif Thai",
  description: "A Thai serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["thai font", "noto", "article", "condensed"],
  font: {
    family: "Noto Serif Thai",
    import: "Noto_Serif_Thai",
    variable: "--font-thai",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-thai",
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Thai",
  },
  about: {
    class: "serif",
    scripts: ["Thai", "Latin"],
    languages: ["th"],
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
    latinKb: 35,
    suits: "articles and titles in Thai",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-thai",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thai)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifthai/OFL.txt",
  },
} as const satisfies Item;
