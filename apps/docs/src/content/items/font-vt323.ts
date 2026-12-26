import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-vt323",
  title: "VT323",
  description: "The glyphs of a DEC text terminal of the 1980s, for green-on-black screens.",
  category: "typography",
  keywords: ["terminal", "dec", "retro computer", "pixel font", "one weight"],
  notes: [oneWeight],
  font: {
    family: "VT323",
    import: "VT323",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/vt323",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/VT323",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 18,
    suits: "terminal looks, text adventures and logs",
    goesWith: [
      {
        font: "font-share-tech-mono",
        for: "smooth text",
      },
      {
        font: "font-press-start-2p",
        for: "titles",
      },
    ],
    copyright: "Copyright 2011, The VT323 Project Authors (peter.hull@oikoi.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/vt323/OFL.txt",
  },
} as const satisfies Item;
