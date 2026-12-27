import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-yeseva-one",
  title: "Yeseva One",
  description: "A dark, curvy display serif for Latin and Cyrillic titles.",
  category: "typography",
  keywords: ["cyrillic", "russian", "feminine", "beauty", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Yeseva One",
    import: "Yeseva_One",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/yeseva-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yeseva+One",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 17,
    suits: "beauty, recipes and Russian headings",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-josefin-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2012 The Yeseva One Project Authors (lemonad@jovanny.ru), with Reserved Font Name "Yeseva".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yesevaone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
