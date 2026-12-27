import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-markazi-text",
  title: "Markazi Text",
  description: "A compact Arabic text face for Persian and Arabic news in narrow columns.",
  category: "typography",
  keywords: ["persian font", "naskh", "newspaper", "compact", "rtl"],
  font: {
    family: "Markazi Text",
    import: "Markazi_Text",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="fa"], [lang|="ar"], [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/markazi-text",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Markazi+Text",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["fa", "ar"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 24,
    suits: "news and books in Persian or Arabic",
    goesWith: [
      {
        font: "font-estedad",
        for: "headings",
      },
      {
        font: "font-noto-kufi-arabic",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2017 The Markazi Text Project Authors (https://github.com/BornaIz/markazitext)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/markazitext/OFL.txt",
  },
} as const satisfies Item;
