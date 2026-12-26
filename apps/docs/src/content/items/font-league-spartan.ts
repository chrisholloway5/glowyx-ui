import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-league-spartan",
  title: "League Spartan",
  description: "A bold, tightly set geometric sans after American type of the early 20th century.",
  category: "typography",
  keywords: ["futura alternative", "geometric sans", "bold", "logo"],
  font: {
    family: "League Spartan",
    import: "League_Spartan",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/league-spartan",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/League+Spartan",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 23,
    suits: "logos, banners and short headings",
    goesWith: [
      {
        font: "font-libre-baskerville",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The League Spartan Project Authors (https://github.com/theleagueof/league-spartan)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/leaguespartan/OFL.txt",
  },
} as const satisfies Item;
