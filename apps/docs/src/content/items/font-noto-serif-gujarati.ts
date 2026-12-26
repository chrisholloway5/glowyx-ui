import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-gujarati",
  title: "Noto Serif Gujarati",
  description: "A Gujarati text serif in nine weights, for articles and headings.",
  category: "typography",
  keywords: ["gujarati font", "noto", "book", "article"],
  font: {
    family: "Noto Serif Gujarati",
    import: "Noto_Serif_Gujarati",
    variable: "--font-gujarati",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="gu"], [lang|="gu"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-gujarati",
    subsets: ["gujarati", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Gujarati",
  },
  about: {
    class: "serif",
    scripts: ["Gujarati", "Latin"],
    languages: ["gu"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 36,
    suits: "news, books and invitations in Gujarati",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-gujarati",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/gujarati)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifgujarati/OFL.txt",
  },
} as const satisfies Item;
