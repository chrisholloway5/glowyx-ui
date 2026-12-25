import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-alef",
  title: "Alef",
  description: "A Hebrew sans drawn pixel by pixel for screens, to replace Arial there.",
  category: "typography",
  keywords: ["hebrew font", "screen", "israel", "rtl"],
  font: {
    family: "Alef",
    import: "Alef",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/alef",
    weights: ["400", "700"],
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alef",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    latinKb: 20,
    suits: "Hebrew text at small sizes",
    goesWith: [
      {
        font: "font-david-libre",
        for: "reading",
      },
      {
        font: "font-open-sans",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright (c) 2012, HaGilda & Mushon Zer-Aviv (<http://alef.hagilda.com|alef@hagilda.com>), with Reserved Font Name Alef.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alef/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
