import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-kosugi-maru",
  title: "Kosugi Maru",
  description: "A round Japanese gothic first made for Android, with Latin of half width.",
  category: "typography",
  keywords: ["japanese font", "rounded", "android", "one weight"],
  notes: [noBold],
  font: {
    family: "Kosugi Maru",
    import: "Kosugi_Maru",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/kosugi-maru",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Kosugi+Maru",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 8,
    sliced: true,
    suits: "labels, menus and friendly notices in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
      {
        font: "font-zen-maru-gothic",
        for: "bold headings",
      },
    ],
    copyright:
      "Copyright 2010 The Kosugi Maru Project Authors (https://github.com/googlefonts/kosugi-maru)",
    licenceText: "https://github.com/google/fonts/blob/main/apache/kosugimaru/LICENSE.txt",
  },
} as const satisfies Item;
