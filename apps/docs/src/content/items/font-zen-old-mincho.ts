import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-zen-old-mincho",
  title: "Zen Old Mincho",
  description: "A Japanese mincho with a classic skeleton, from regular to bold.",
  category: "typography",
  keywords: ["japanese font", "mincho", "classic", "headline"],
  font: {
    family: "Zen Old Mincho",
    import: "Zen_Old_Mincho",
    variable: "--font-japanese",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zen-old-mincho",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Zen+Old+Mincho",
  },
  about: {
    class: "serif",
    scripts: ["Japanese", "Cyrillic", "Greek", "Latin"],
    languages: ["ja"],
    latinKb: 15,
    sliced: true,
    suits: "magazines, inns and bold serif titles in Japanese",
    goesWith: [
      {
        font: "font-zen-kaku-gothic-new",
        for: "text",
      },
      {
        font: "font-eb-garamond",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2021 The Zen Old Mincho Project Authors (https://github.com/googlefonts/zen-oldmincho)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zenoldmincho/OFL.txt",
  },
} as const satisfies Item;
