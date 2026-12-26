import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-parisienne",
  title: "Parisienne",
  description: "A bouncing connected script after an American advert of the 1960s.",
  category: "typography",
  keywords: ["1960s", "romantic", "boutique", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Parisienne",
    import: "Parisienne",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/parisienne",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Parisienne",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 22,
    suits: "boutiques, romance and invitations",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-quattrocento",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Parisienne"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/parisienne/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
