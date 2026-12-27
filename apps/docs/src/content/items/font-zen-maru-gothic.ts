import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-zen-maru-gothic",
  title: "Zen Maru Gothic",
  description: "A round-cornered Japanese gothic that stays soft when it turns bold.",
  category: "typography",
  keywords: ["japanese font", "rounded", "maru gothic", "soft"],
  font: {
    family: "Zen Maru Gothic",
    import: "Zen_Maru_Gothic",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/zen-maru-gothic",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Zen+Maru+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Greek", "Latin"],
    languages: ["ja"],
    latinKb: 11,
    sliced: true,
    suits: "families, beauty and food in Japanese",
    goesWith: [
      {
        font: "font-zen-kaku-gothic-new",
        for: "text",
      },
      {
        font: "font-nunito",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2021 The Zen Maru Gothic Project Authors (https://github.com/googlefonts/zen-marugothic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zenmarugothic/OFL.txt",
  },
} as const satisfies Item;
