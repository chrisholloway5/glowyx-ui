import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-jacquard-24",
  title: "Jacquard 24",
  description: "A pixel blackletter after a Berlin needlepoint alphabet of about 1880.",
  category: "typography",
  keywords: ["blackletter", "pixel font", "embroidery", "cross stitch", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Jacquard 24",
    import: "Jacquard_24",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/jacquard-24",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Jacquard+24",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 35,
    suits: "embroidery, fantasy games and headings",
    goesWith: [
      {
        font: "font-jersey-10",
        for: "second lines",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jacquard)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/jacquard24/OFL.txt",
  },
} as const satisfies Item;
