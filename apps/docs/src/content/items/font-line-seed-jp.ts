import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-line-seed-jp",
  title: "LINE Seed JP",
  description: "The round, geometric sans of a Japanese messenger, for labels and titles.",
  category: "typography",
  keywords: ["japanese font", "messenger", "geometric", "brand"],
  font: {
    family: "LINE Seed JP",
    import: "LINE_Seed_JP",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/line-seed-jp",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/LINE+Seed+JP",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 21,
    sliced: true,
    suits: "apps, chats and buttons in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "long texts",
      },
      {
        font: "font-roboto-mono",
        for: "figures",
      },
    ],
    copyright: "© LY Corporation",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lineseedjp/OFL.txt",
  },
} as const satisfies Item;
