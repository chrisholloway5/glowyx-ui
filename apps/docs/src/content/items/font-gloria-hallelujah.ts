import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gloria-hallelujah",
  title: "Gloria Hallelujah",
  description: "A wide, comic-like student hand that works well in capitals.",
  category: "typography",
  keywords: ["comic", "student", "wide", "funny", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Gloria Hallelujah",
    import: "Gloria_Hallelujah",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/gloria-hallelujah",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gloria+Hallelujah",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 18,
    suits: "comics, memes and speech bubbles",
    goesWith: [
      {
        font: "font-comic-neue",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gloriahallelujah/OFL.txt",
  },
} as const satisfies Item;
