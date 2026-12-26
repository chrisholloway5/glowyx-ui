import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-noto-sans-tifinagh",
  title: "Noto Sans Tifinagh",
  description: "A sans for Tifinagh, the letters of Amazigh in Morocco and the Sahara.",
  category: "typography",
  keywords: ["tifinagh font", "amazigh", "berber", "tamazight", "one weight"],
  notes: [noBold],
  font: {
    family: "Noto Sans Tifinagh",
    import: "Noto_Sans_Tifinagh",
    variable: "--font-tifinagh",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="zgh"], [lang|="zgh"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/noto-sans-tifinagh",
    weights: ["400"],
    subsets: ["tifinagh", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Tifinagh",
  },
  about: {
    class: "sans",
    scripts: ["Tifinagh", "Latin"],
    languages: ["zgh"],
    latinKb: 16,
    suits: "signs, schools and sites in Amazigh",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-arabic",
        for: "Arabic beside it",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/tifinagh)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanstifinagh/OFL.txt",
  },
} as const satisfies Item;
