import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-black-ops-one",
  title: "Black Ops One",
  description: "A heavy military stencil in one weight, for games and warning signs.",
  category: "typography",
  keywords: ["military", "stencil", "army", "game", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Black Ops One",
    import: "Black_Ops_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/black-ops-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Black+Ops+One",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 31,
    suits: "action games, airsoft and warnings",
    goesWith: [
      {
        font: "font-rajdhani",
        for: "text",
      },
      {
        font: "font-roboto-condensed",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Black-Ops Project Authors (https://github.com/googlefonts/googlefonts-project-template)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/blackopsone/OFL.txt",
  },
} as const satisfies Item;
