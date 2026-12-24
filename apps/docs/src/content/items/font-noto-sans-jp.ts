import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-jp",
  title: "Noto Sans JP",
  description: "A plain Japanese gothic for interfaces, from thin to black.",
  category: "typography",
  keywords: ["japanese font", "gothic", "source han sans", "cjk"],
  font: {
    family: "Noto Sans JP",
    import: "Noto_Sans_JP",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-jp",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+JP",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["ja"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 24,
    sliced: true,
    suits: "interfaces and texts in Japanese",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-inter",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2014-2021 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansjp/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
