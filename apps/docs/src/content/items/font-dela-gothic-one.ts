import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-dela-gothic-one",
  title: "Dela Gothic One",
  description: "A flat, extremely thick Japanese gothic for posters and packages.",
  category: "typography",
  keywords: ["japanese font", "poster", "black", "packaging", "one weight"],
  notes: [noBold],
  font: {
    family: "Dela Gothic One",
    import: "Dela_Gothic_One",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/dela-gothic-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Dela+Gothic+One",
  },
  about: {
    class: "display",
    scripts: ["Japanese", "Cyrillic", "Greek", "Latin", "Vietnamese"],
    languages: ["ja"],
    latinKb: 14,
    sliced: true,
    suits: "sales, film titles and shop windows in Japanese",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
      {
        font: "font-zen-kaku-gothic-new",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/delagothicone/OFL.txt",
  },
} as const satisfies Item;
