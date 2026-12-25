import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-italiana",
  title: "Italiana",
  description: "A thin, calligraphic roman with drawn-out joints, for magazine titles.",
  category: "typography",
  keywords: ["italian", "calligraphic", "thin", "magazine", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Italiana",
    import: "Italiana",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/italiana",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Italiana",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 10,
    suits: "fashion, magazines and wine",
    goesWith: [
      {
        font: "font-mulish",
        for: "text",
      },
      {
        font: "font-montserrat",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Santiago Orozco (hi@typemade.mx), with Reserved Font Name "Italiana".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/italiana/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
