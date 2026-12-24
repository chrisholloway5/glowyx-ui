import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-naskh-arabic",
  title: "Noto Naskh Arabic",
  description: "Arabic in the traditional naskh style, for articles and longer texts.",
  category: "typography",
  keywords: ["arabic font", "naskh", "reading", "rtl"],
  font: {
    family: "Noto Naskh Arabic",
    import: "Noto_Naskh_Arabic",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-naskh-arabic",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Naskh+Arabic",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 20,
    suits: "articles and books in Arabic",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notonaskharabic/OFL.txt",
  },
} as const satisfies Item;
