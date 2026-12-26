import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-tibetan",
  title: "Noto Serif Tibetan",
  description: "The headed Tibetan of printed books, in nine weights.",
  category: "typography",
  keywords: ["tibetan font", "dzongkha", "uchen", "noto"],
  font: {
    family: "Noto Serif Tibetan",
    import: "Noto_Serif_Tibetan",
    variable: "--font-tibetan",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="bo"], [lang|="dz"], [lang|="bo"] :is(h1, h2, h3, h4, h5, h6), [lang|="dz"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-tibetan",
    subsets: ["tibetan", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Tibetan",
  },
  about: {
    class: "serif",
    scripts: ["Tibetan", "Latin"],
    languages: ["bo", "dz"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 35,
    suits: "texts in Tibetan and Dzongkha",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/tibetan)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriftibetan/OFL.txt",
  },
} as const satisfies Item;
