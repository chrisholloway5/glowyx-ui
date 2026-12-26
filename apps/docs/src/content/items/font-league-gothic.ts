import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-league-gothic",
  title: "League Gothic",
  description: "A revival of Alternate Gothic of 1903, narrow, dark and tightly set.",
  category: "typography",
  keywords: ["alternate gothic", "narrow", "poster", "news", "one weight"],
  notes: [oneWeight],
  font: {
    family: "League Gothic",
    import: "League_Gothic",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/league-gothic",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/League+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 10,
    suits: "newspaper headlines and posters",
    goesWith: [
      {
        font: "font-libre-franklin",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2010 The League Gothic Project Authors (https://github.com/theleagueof/league-gothic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/leaguegothic/OFL.txt",
  },
} as const satisfies Item;
