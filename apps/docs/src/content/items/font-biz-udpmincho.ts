import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-biz-udpmincho",
  title: "BIZ UDPMincho",
  description: "A sturdy Japanese mincho whose thin strokes stay visible on screens.",
  category: "typography",
  keywords: ["japanese font", "universal design", "accessible font", "mincho", "business"],
  font: {
    family: "BIZ UDPMincho",
    import: "BIZ_UDPMincho",
    variable: "--font-japanese",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/biz-udpmincho",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/BIZ+UDPMincho",
  },
  about: {
    class: "serif",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 34,
    sliced: true,
    suits: "documents, contracts and reading in Japanese",
    goesWith: [
      {
        font: "font-biz-udpgothic",
        for: "headings",
      },
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2022 The BIZ UDMincho Project Authors (https://github.com/googlefonts/morisawa-biz-ud-mincho)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bizudpmincho/OFL.txt",
  },
} as const satisfies Item;
