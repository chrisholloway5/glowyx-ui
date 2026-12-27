import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-audiowide",
  title: "Audiowide",
  description: "Tube-like letters with soft corners, for audio gear and racing.",
  category: "typography",
  keywords: ["techno", "racing", "music", "neon tube", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Audiowide",
    import: "Audiowide",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/audiowide",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Audiowide",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "electronic music, game menus and sports",
    goesWith: [
      {
        font: "font-titillium-web",
        for: "text",
      },
      {
        font: "font-exo-2",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012, Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Audiowide"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/audiowide/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
