import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-lalezar",
  title: "Lalezar",
  description: "The fat lettering of Iranian film posters of the 1960s and 1970s.",
  category: "typography",
  keywords: ["persian font", "film poster", "retro", "bold", "rtl", "one weight"],
  notes: [noBold],
  font: {
    family: "Lalezar",
    import: "Lalezar",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="fa"], [lang|="ar"], [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/lalezar",
    weights: ["400"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lalezar",
  },
  about: {
    class: "display",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["fa", "ar"],
    latinKb: 16,
    suits: "film, street food and Persian pop culture",
    goesWith: [
      {
        font: "font-vazirmatn",
        for: "text",
      },
      {
        font: "font-estedad",
        for: "text",
      },
    ],
    copyright: "Copyright 2015 The Lalezar Project Authors (https://github.com/BornaIz/Lalezar)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lalezar/OFL.txt",
  },
} as const satisfies Item;
