import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-playball",
  title: "Playball",
  description: "An athletic script with sweeping capitals, as on a baseball shirt.",
  category: "typography",
  keywords: ["baseball", "sport", "team", "script", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Playball",
    import: "Playball",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/playball",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playball",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 33,
    suits: "teams, club shirts and match days",
    goesWith: [
      {
        font: "font-oswald",
        for: "second lines",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Playball Project Authors (https://github.com/googlefonts/play-ball)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playball/OFL.txt",
  },
} as const satisfies Item;
