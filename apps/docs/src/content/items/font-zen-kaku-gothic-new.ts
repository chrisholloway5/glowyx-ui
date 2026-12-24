import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-zen-kaku-gothic-new",
  title: "Zen Kaku Gothic New",
  description: "A calm Japanese gothic with a classic touch, for brands and portfolios.",
  category: "typography",
  keywords: ["japanese font", "gothic", "brand", "cjk"],
  font: {
    family: "Zen Kaku Gothic New",
    import: "Zen_Kaku_Gothic_New",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zen-kaku-gothic-new",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Zen+Kaku+Gothic+New",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 10,
    sliced: true,
    suits: "brands, portfolios and shops in Japanese",
    goesWith: [
      {
        font: "font-work-sans",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2022 The Zen Kaku Gothic Project Authors (https://github.com/googlefonts/zen-kakugothic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zenkakugothicnew/OFL.txt",
  },
} as const satisfies Item;
