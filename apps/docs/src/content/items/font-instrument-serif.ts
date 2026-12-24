import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-instrument-serif",
  title: "Instrument Serif",
  description: "A narrow display serif in one weight, for large headlines on launch pages.",
  category: "typography",
  keywords: ["launch page", "condensed serif", "headline", "hero"],
  notes: [oneWeight],
  font: {
    family: "Instrument Serif",
    import: "Instrument_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/instrument-serif",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Instrument+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 21,
    suits: "large headlines and product launches",
    goesWith: [
      {
        font: "font-instrument-sans",
        for: "all other text",
      },
    ],
    copyright:
      "Copyright 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/instrumentserif/OFL.txt",
  },
} as const satisfies Item;
