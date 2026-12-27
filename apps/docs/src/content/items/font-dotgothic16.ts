import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-dotgothic16",
  title: "DotGothic16",
  description: "The 16-dot Japanese of old video games and mobile phones.",
  category: "typography",
  keywords: ["japanese font", "pixel font", "retro game", "8-bit", "one weight"],
  notes: [noBold],
  font: {
    family: "DotGothic16",
    import: "DotGothic16",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/dotgothic16",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DotGothic16",
  },
  about: {
    class: "display",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 9,
    sliced: true,
    suits: "retro games and phone nostalgia in Japanese",
    goesWith: [
      {
        font: "font-press-start-2p",
        for: "Latin titles",
      },
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dotgothic16/OFL.txt",
  },
} as const satisfies Item;
