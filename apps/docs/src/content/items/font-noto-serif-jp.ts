import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-jp",
  title: "Noto Serif JP",
  description: "A Japanese mincho for articles, books and quiet titles.",
  category: "typography",
  keywords: ["japanese font", "mincho", "source han serif", "cjk"],
  font: {
    family: "Noto Serif JP",
    import: "Noto_Serif_JP",
    variable: "--font-japanese",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-jp",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+JP",
  },
  about: {
    class: "serif",
    scripts: ["Japanese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["ja"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 33,
    sliced: true,
    suits: "articles, books and menus in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2012 Google Inc. All Rights Reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifjp/OFL.txt",
  },
} as const satisfies Item;
