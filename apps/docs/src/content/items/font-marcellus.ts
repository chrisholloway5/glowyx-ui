import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-marcellus",
  title: "Marcellus",
  description: "A flared roman after stone inscriptions, less formal than plain capitals.",
  category: "typography",
  keywords: ["roman", "inscription", "flared", "hotel", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Marcellus",
    import: "Marcellus",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/marcellus",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Marcellus",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "hotels, museums and book covers",
    goesWith: [
      {
        font: "font-mulish",
        for: "text",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012, Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Marcellus"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/marcellus/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
