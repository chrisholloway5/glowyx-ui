import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tiro-kannada",
  title: "Tiro Kannada",
  description: "A literary Kannada with traditional letter shapes, for prose and verse.",
  category: "typography",
  keywords: ["kannada font", "literature", "book", "traditional", "one weight"],
  notes: [noBold],
  font: {
    family: "Tiro Kannada",
    import: "Tiro_Kannada",
    variable: "--font-kannada",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="kn"], [lang|="kn"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/tiro-kannada",
    weights: ["400"],
    subsets: ["kannada", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tiro+Kannada",
  },
  about: {
    class: "serif",
    scripts: ["Kannada", "Latin"],
    languages: ["kn"],
    italic: true,
    latinKb: 26,
    suits: "novels, poems and classics in Kannada",
    goesWith: [
      {
        font: "font-hind-mysuru",
        for: "the interface",
      },
      {
        font: "font-noto-sans-kannada",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2020 The Indigo Project Authors (https://github.com/TiroTypeworks/Indigo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tirokannada/OFL.txt",
  },
} as const satisfies Item;
