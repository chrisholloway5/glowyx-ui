import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tiro-bangla",
  title: "Tiro Bangla",
  description: "A literary Bengali face with an italic for the Latin beside it.",
  category: "typography",
  keywords: ["bengali font", "bangla", "literature", "book", "one weight"],
  notes: [noBold],
  font: {
    family: "Tiro Bangla",
    import: "Tiro_Bangla",
    variable: "--font-bengali",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/tiro-bangla",
    weights: ["400"],
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tiro+Bangla",
  },
  about: {
    class: "serif",
    scripts: ["Bengali", "Latin"],
    languages: ["bn", "as"],
    italic: true,
    latinKb: 26,
    suits: "novels, poems and essays in Bengali",
    goesWith: [
      {
        font: "font-hind-siliguri",
        for: "the interface",
      },
      {
        font: "font-noto-sans-bengali",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2020 The Indigo Project Authors (https://github.com/TiroTypeworks/Indigo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tirobangla/OFL.txt",
  },
} as const satisfies Item;
