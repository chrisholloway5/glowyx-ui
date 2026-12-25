import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-suez-one",
  title: "Suez One",
  description: "A heavy Hebrew display serif with the pull of a broad pen.",
  category: "typography",
  keywords: ["hebrew font", "display serif", "bold", "rtl", "one weight"],
  notes: [noBold],
  font: {
    family: "Suez One",
    import: "Suez_One",
    variable: "--font-hebrew",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/suez-one",
    weights: ["400"],
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Suez+One",
  },
  about: {
    class: "serif",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    latinKb: 15,
    suits: "Hebrew headlines, menus and book covers",
    goesWith: [
      {
        font: "font-assistant",
        for: "text",
      },
      {
        font: "font-david-libre",
        for: "text",
      },
    ],
    copyright: "Copyright 2016 Michal Sahar. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/suezone/OFL.txt",
  },
} as const satisfies Item;
