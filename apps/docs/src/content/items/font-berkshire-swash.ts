import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-berkshire-swash",
  title: "Berkshire Swash",
  description: "Bold letters with curled capitals, between a serif and a script.",
  category: "typography",
  keywords: ["swash", "sweet", "bakery", "vintage", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Berkshire Swash",
    import: "Berkshire_Swash",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/berkshire-swash",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Berkshire+Swash",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 17,
    suits: "sweets, bakeries and fairy tales",
    goesWith: [
      {
        font: "font-lora",
        for: "text",
      },
      {
        font: "font-quattrocento",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Berkshire Swash"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/berkshireswash/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
