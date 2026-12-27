import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-special-gothic-expanded-one",
  title: "Special Gothic Expanded One",
  description: "A very wide, very heavy gothic in one weight, for a single strong line.",
  category: "typography",
  keywords: ["wide", "heavy", "agency", "headline", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Special Gothic Expanded One",
    import: "Special_Gothic_Expanded_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/special-gothic-expanded-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Special+Gothic+Expanded+One",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 23,
    suits: "agencies, campaigns and one-line headlines",
    goesWith: [
      {
        font: "font-special-gothic",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Special Gothic Project Authors (https://github.com/AlistairMcCready/Special-Gothic/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/specialgothicexpandedone/OFL.txt",
  },
} as const satisfies Item;
