import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pridi",
  title: "Pridi",
  description: "A soft Thai slab serif with small loops, for headings and text.",
  category: "typography",
  keywords: ["thai font", "slab serif", "looped", "joyful"],
  font: {
    family: "Pridi",
    import: "Pridi",
    variable: "--font-thai",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/pridi",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pridi",
  },
  about: {
    class: "serif",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    latinKb: 20,
    suits: "magazines, food and headings in Thai",
    goesWith: [
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
      {
        font: "font-k2d",
        for: "captions",
      },
    ],
    copyright: "Copyright (c) 2015, Cadson Demak (info@cadsondemak.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pridi/OFL.txt",
  },
} as const satisfies Item;
