import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-sacramento",
  title: "Sacramento",
  description: "A thin, even line that joins most letters, after 1950s brochures.",
  category: "typography",
  keywords: ["monoline", "1950s", "brochure", "wedding", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Sacramento",
    import: "Sacramento",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/sacramento",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sacramento",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 23,
    suits: "invitations, brochures and signatures",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-lora",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2012, Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names 'Sacramento'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sacramento/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
