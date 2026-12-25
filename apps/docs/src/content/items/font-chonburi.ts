import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-chonburi",
  title: "Chonburi",
  description: "A high-contrast Thai display serif with loops, in one weight.",
  category: "typography",
  keywords: ["thai font", "didone", "elegant", "fashion", "one weight"],
  notes: [noBold],
  font: {
    family: "Chonburi",
    import: "Chonburi",
    variable: "--font-thai",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/chonburi",
    weights: ["400"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chonburi",
  },
  about: {
    class: "serif",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    latinKb: 18,
    suits: "fashion, hotels and magazine titles in Thai",
    goesWith: [
      {
        font: "font-taviraj",
        for: "text",
      },
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
    ],
    copyright: "Copyright (c) 2015, Cadson Demak (info@cadsondemak.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chonburi/OFL.txt",
  },
} as const satisfies Item;
