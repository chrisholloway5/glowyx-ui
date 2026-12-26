import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gfs-didot",
  title: "GFS Didot",
  description: "Didot's Greek of 1805, still the usual look of a printed Greek book.",
  category: "typography",
  keywords: ["greek font", "didot", "book", "polytonic", "one weight"],
  notes: [noBold],
  font: {
    family: "GFS Didot",
    import: "GFS_Didot",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/gfs-didot",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/GFS+Didot",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Greek", "Vietnamese"],
    latinKb: 15,
    suits: "Greek books, poems and classical texts",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "captions",
      },
      {
        font: "font-commissioner",
        for: "headings",
      },
    ],
    copyright:
      "Copyright (c) <17/12/07>, <GREEK FONT SOCIETY> (<http://www.greekfontsociety.org|gfs@greekfontsociety.org>), with Reserved Font Name <GFS Didot>.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gfsdidot/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
