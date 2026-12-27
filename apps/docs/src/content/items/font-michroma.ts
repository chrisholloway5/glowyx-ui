import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-michroma",
  title: "Michroma",
  description: "The rounded square of 1960s science fiction, very wide and light.",
  category: "typography",
  keywords: ["microgramma", "eurostile alternative", "sci-fi", "spaceship", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Michroma",
    import: "Michroma",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/michroma",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Michroma",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 17,
    suits: "spaceships, hi-fi and technical labels",
    goesWith: [
      {
        font: "font-exo-2",
        for: "text",
      },
      {
        font: "font-saira",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Michroma Project Authors (https://github.com/googlefonts/Michroma-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/michroma/OFL.txt",
  },
} as const satisfies Item;
