import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-hachi-maru-pop",
  title: "Hachi Maru Pop",
  description: "The round, cute handwriting of Japanese schoolgirls around 1980.",
  category: "typography",
  keywords: ["japanese font", "kawaii", "handwriting", "1980s", "one weight"],
  notes: [noBold],
  font: {
    family: "Hachi Maru Pop",
    import: "Hachi_Maru_Pop",
    variable: "--font-japanese",
    fallback: "cursive",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hachi-maru-pop",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hachi+Maru+Pop",
  },
  about: {
    class: "handwriting",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 16,
    sliced: true,
    suits: "diaries, stickers and cute titles in Japanese",
    goesWith: [
      {
        font: "font-zen-maru-gothic",
        for: "text",
      },
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Hachi Maru Pop Project Authors (https://github.com/noriokanisawa/HachiMaruPop)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hachimarupop/OFL.txt",
  },
} as const satisfies Item;
