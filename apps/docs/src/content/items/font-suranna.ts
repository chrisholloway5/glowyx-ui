import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-suranna",
  title: "Suranna",
  description: "A Telugu news face whose strokes grow heavier towards the foot.",
  category: "typography",
  keywords: ["telugu font", "news", "contrast", "book", "one weight"],
  notes: [noBold],
  font: {
    family: "Suranna",
    import: "Suranna",
    variable: "--font-telugu",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/suranna",
    weights: ["400"],
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Suranna",
  },
  about: {
    class: "serif",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
    latinKb: 12,
    suits: "stories and essays in Telugu",
    goesWith: [
      {
        font: "font-ramabhadra",
        for: "headings",
      },
      {
        font: "font-mandali",
        for: "captions",
      },
    ],
    copyright:
      "Copyright (c) 2012 Andhrapradesh Society for Knowledge Networks (fonts.siliconandhra.org). Copyright (c) 2011, Cyreal (www.cyreal.org) with Reserved Font Name 'Prata'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/suranna/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
