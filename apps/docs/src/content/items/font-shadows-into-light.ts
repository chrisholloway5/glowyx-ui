import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-shadows-into-light",
  title: "Shadows Into Light",
  description: "A thin, neat, slightly slanting hand, for captions and thank-you notes.",
  category: "typography",
  keywords: ["neat", "thank you", "caption", "thin", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Shadows Into Light",
    import: "Shadows_Into_Light",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/shadows-into-light",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Shadows+Into+Light",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 16,
    suits: "captions, thank-you notes and photo albums",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-lato",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/shadowsintolight/OFL.txt",
  },
} as const satisfies Item;
