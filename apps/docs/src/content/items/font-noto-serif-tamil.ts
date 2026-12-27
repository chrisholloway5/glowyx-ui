import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-tamil",
  title: "Noto Serif Tamil",
  description: "A Tamil text serif with a slanted style as well, in nine weights.",
  category: "typography",
  keywords: ["tamil font", "noto", "book", "italic"],
  font: {
    family: "Noto Serif Tamil",
    import: "Noto_Serif_Tamil",
    variable: "--font-tamil",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-tamil",
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Tamil",
  },
  about: {
    class: "serif",
    scripts: ["Tamil", "Latin"],
    languages: ["ta"],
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
    italic: true,
    latinKb: 36,
    suits: "articles and books in Tamil",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-tamil",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/tamil)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoseriftamil/OFL.txt",
  },
} as const satisfies Item;
