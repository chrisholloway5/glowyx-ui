import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-uncial-antiqua",
  title: "Uncial Antiqua",
  description: "The rounded hand of early medieval monks, for Celtic and fantasy titles.",
  category: "typography",
  keywords: ["uncial", "celtic", "irish", "medieval", "fantasy", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Uncial Antiqua",
    import: "Uncial_Antiqua",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/uncial-antiqua",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Uncial+Antiqua",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 20,
    suits: "Celtic themes, fantasy games and pubs",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
      {
        font: "font-alegreya",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Uncial Antiqua"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/uncialantiqua/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
