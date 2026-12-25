import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-staatliches",
  title: "Staatliches",
  description: "Tight capitals after Herbert Bayer's lettering for the 1923 Bauhaus catalogue.",
  category: "typography",
  keywords: ["bauhaus", "capitals", "poster", "exhibition", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Staatliches",
    import: "Staatliches",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/staatliches",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Staatliches",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 15,
    suits: "exhibitions, festivals and posters",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2018 The Staatliches Authors (https://github.com/googlefonts/staatliches)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/staatliches/OFL.txt",
  },
} as const satisfies Item;
