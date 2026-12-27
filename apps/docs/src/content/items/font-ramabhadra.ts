import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-ramabhadra",
  title: "Ramabhadra",
  description: "Round, heavy Telugu letters with small temple-shaped tips, for headlines.",
  category: "typography",
  keywords: ["telugu font", "headline", "poster", "bold", "one weight"],
  notes: [noBold],
  font: {
    family: "Ramabhadra",
    import: "Ramabhadra",
    variable: "--font-telugu",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/ramabhadra",
    weights: ["400"],
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Ramabhadra",
  },
  about: {
    class: "display",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
    latinKb: 10,
    suits: "headlines and posters in Telugu",
    goesWith: [
      {
        font: "font-mandali",
        for: "text",
      },
      {
        font: "font-hind-guntur",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2012 Andhra Pradesh Society for Knowledge Networks (fonts.siliconandhra.org). Digitized data copyright (c) 2010-2012 Google Corporation.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ramabhadra/OFL.txt",
  },
} as const satisfies Item;
