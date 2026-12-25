import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-biz-udpgothic",
  title: "BIZ UDPGothic",
  description: "A Japanese gothic designed for as many readers as possible, wide and open.",
  category: "typography",
  keywords: ["japanese font", "universal design", "accessible font", "business", "school"],
  font: {
    family: "BIZ UDPGothic",
    import: "BIZ_UDPGothic",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/biz-udpgothic",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/BIZ+UDPGothic",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 28,
    sliced: true,
    suits: "forms, schools and documents in Japanese",
    goesWith: [
      {
        font: "font-biz-udpmincho",
        for: "reading",
      },
      {
        font: "font-noto-sans-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2022 The BIZ UDGothic Project Authors (https://github.com/googlefonts/morisawa-biz-ud-mincho)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bizudpgothic/OFL.txt",
  },
} as const satisfies Item;
