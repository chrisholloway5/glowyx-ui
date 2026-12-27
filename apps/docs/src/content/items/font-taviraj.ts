import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-taviraj",
  title: "Taviraj",
  description: "A wide, formal Thai serif with loops, thick and thin like its Latin.",
  category: "typography",
  keywords: ["thai font", "looped", "serif", "formal", "book"],
  font: {
    family: "Taviraj",
    import: "Taviraj",
    variable: "--font-thai",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/taviraj",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Taviraj",
  },
  about: {
    class: "serif",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 22,
    suits: "books, ceremonies and formal texts in Thai",
    goesWith: [
      {
        font: "font-prompt",
        for: "headings",
      },
      {
        font: "font-k2d",
        for: "captions",
      },
    ],
    copyright: "Copyright (c) 2015, Cadson Demak (info@cadsondemak.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/taviraj/OFL.txt",
  },
} as const satisfies Item;
