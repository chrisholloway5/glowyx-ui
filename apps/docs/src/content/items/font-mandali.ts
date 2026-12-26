import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-mandali",
  title: "Mandali",
  description: "A round Telugu text face for news, rich in joined consonants.",
  category: "typography",
  keywords: ["telugu font", "news", "article", "conjuncts", "one weight"],
  notes: [noBold],
  font: {
    family: "Mandali",
    import: "Mandali",
    variable: "--font-telugu",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mandali",
    weights: ["400"],
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mandali",
  },
  about: {
    class: "sans",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
    latinKb: 12,
    suits: "news and articles in Telugu",
    goesWith: [
      {
        font: "font-ramabhadra",
        for: "headings",
      },
      {
        font: "font-hind-guntur",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright (c) 2012 SiliconAndhra (fonts.siliconandhra.org). Copyright (c) 2011, Vernon Adams (vern@newtypography.co.uk), with Reserved Font Name Nunito",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mandali/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
