import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-fjalla-one",
  title: "Fjalla One",
  description: "A narrow gothic with a little contrast, adjusted for the grid of a screen.",
  category: "typography",
  keywords: ["condensed", "news", "headline", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Fjalla One",
    import: "Fjalla_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/fjalla-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fjalla+One",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 44,
    suits: "news headlines and sidebars",
    goesWith: [
      {
        font: "font-noticia-text",
        for: "text",
      },
      {
        font: "font-source-sans-3",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2012 The Fjalla One Project Authors (https://github.com/SorkinType/FjallaOne)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/fjallaone/OFL.txt",
  },
} as const satisfies Item;
