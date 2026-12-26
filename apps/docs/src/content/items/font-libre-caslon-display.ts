import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-libre-caslon-display",
  title: "Libre Caslon Display",
  description: "Caslon cut fine for headlines, too thin for text below 40 px.",
  category: "typography",
  keywords: ["caslon", "headline", "elegant", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Libre Caslon Display",
    import: "Libre_Caslon_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/libre-caslon-display",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Caslon+Display",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 25,
    suits: "very large titles over Libre Caslon Text",
    goesWith: [
      {
        font: "font-libre-caslon-text",
        for: "text",
      },
      {
        font: "font-libre-franklin",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2012 The Libre Caslon Display Authors (https://github.com/impallari/Libre-Caslon-Display)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/librecaslondisplay/OFL.txt",
  },
} as const satisfies Item;
