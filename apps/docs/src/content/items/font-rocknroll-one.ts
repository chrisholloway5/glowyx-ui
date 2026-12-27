import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-rocknroll-one",
  title: "RocknRoll One",
  description: "A dancing Japanese pop face with round dots and changing strokes.",
  category: "typography",
  keywords: ["japanese font", "pop", "game", "manga", "one weight"],
  notes: [noBold],
  font: {
    family: "RocknRoll One",
    import: "RocknRoll_One",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/rocknroll-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/RocknRoll+One",
  },
  about: {
    class: "display",
    scripts: ["Japanese", "Latin"],
    languages: ["ja"],
    latinKb: 19,
    sliced: true,
    suits: "games, comics and events in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
      {
        font: "font-m-plus-1p",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The RocknRoll Project Authors (https://github.com/fontworks-fonts/RocknRoll)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rocknrollone/OFL.txt",
  },
} as const satisfies Item;
