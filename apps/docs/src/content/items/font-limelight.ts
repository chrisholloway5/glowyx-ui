import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-limelight",
  title: "Limelight",
  description: "Theatre-poster letters in the style of the 1920s, for cinemas and bars.",
  category: "typography",
  keywords: ["art deco", "1920s", "cinema", "theatre"],
  notes: [oneWeight],
  font: {
    family: "Limelight",
    import: "Limelight",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/limelight",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Limelight",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 23,
    suits: "cinema, bars and invitations",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by Sorkin Type Co (www.sorkintype.com), with Reserved Font Name "Limelight".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/limelight/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
