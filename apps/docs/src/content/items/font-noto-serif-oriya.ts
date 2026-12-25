import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-oriya",
  title: "Noto Serif Oriya",
  description: "An Odia text serif from regular to bold, for articles and books.",
  category: "typography",
  keywords: ["odia font", "oriya", "noto", "book"],
  font: {
    family: "Noto Serif Oriya",
    import: "Noto_Serif_Oriya",
    variable: "--font-oriya",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="or"], [lang|="or"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-oriya",
    subsets: ["oriya", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Oriya",
  },
  about: {
    class: "serif",
    scripts: ["Odia", "Latin"],
    languages: ["or"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 18,
    suits: "news, poems and long texts in Odia",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-oriya",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/oriya)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriforiya/OFL.txt",
  },
} as const satisfies Item;
