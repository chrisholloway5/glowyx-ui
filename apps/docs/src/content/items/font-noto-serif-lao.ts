import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-lao",
  title: "Noto Serif Lao",
  description: "A Lao serif in nine weights, normal or condensed.",
  category: "typography",
  keywords: ["lao font", "laos", "noto", "article"],
  font: {
    family: "Noto Serif Lao",
    import: "Noto_Serif_Lao",
    variable: "--font-lao",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="lo"], [lang|="lo"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-lao",
    subsets: ["lao", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Lao",
  },
  about: {
    class: "serif",
    scripts: ["Lao", "Latin"],
    languages: ["lo"],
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
    latinKb: 29,
    suits: "articles and titles in Lao",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-lao",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/lao)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriflao/OFL.txt",
  },
} as const satisfies Item;
